"use client";

import { type Watch, watchList } from "@/lib/ghosts";
import { inboxRequests } from "@/lib/request-store";
import { MAX_BATCH } from "@/lib/scan-config";
import { groupByDomain } from "@/lib/senders";
import type { Classification, ScannedMessage, ServiceSummary } from "@/lib/types";

/*
 * Scan state lives in a small module-level store (read with useSyncExternalStore),
 * so it survives client navigation and is restored from storage after a refresh
 * without any effect-driven state juggling.
 *
 * Storage, all on this device only and cleared by Disconnect:
 * - sessionStorage: the last scan's results (this tab only)
 * - localStorage: Gemini's answer per domain, so re-scans don't re-ask
 * Deletion requests live in their own store (src/lib/request-store.ts).
 */

export type ScanState =
  | { kind: "idle" }
  | { kind: "listing" }
  | { kind: "fetching"; done: number; total: number }
  | {
      kind: "done";
      summaries: ServiceSummary[];
      scanned: number;
      listed: number;
      partial: boolean;
      finishedAt: number;
    }
  | { kind: "reauth" }
  | { kind: "error"; message: string };

export interface StoreState {
  scan: ScanState;
  classes: Record<string, Classification>;
  classifying: boolean;
}

const SCAN_KEY = "ghostdata:scan:v1";
const CLASSES_KEY = "ghostdata:classes:v1";
/** Domains per /api/classify request, so cards fill in as each batch lands. */
const CLASSIFY_BATCH = 100;

const SERVER_STATE: StoreState = { scan: { kind: "idle" }, classes: {}, classifying: false };

let state: StoreState | null = null;
const listeners = new Set<() => void>();

function readJson<T>(storage: Storage, key: string): T | null {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(storage: Storage, key: string, value: unknown) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (private mode). Results just won't survive a refresh.
  }
}

function load(): StoreState {
  const scan = readJson<ScanState>(sessionStorage, SCAN_KEY);
  const classes = readJson<Record<string, Classification>>(localStorage, CLASSES_KEY) ?? {};
  return { scan: scan?.kind === "done" ? scan : { kind: "idle" }, classes, classifying: false };
}

export function getSnapshot(): StoreState {
  if (!state) state = load();
  return state;
}

export function getServerSnapshot(): StoreState {
  return SERVER_STATE;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function set(patch: Partial<StoreState>) {
  state = { ...getSnapshot(), ...patch };
  if (patch.scan?.kind === "done") writeJson(sessionStorage, SCAN_KEY, patch.scan);
  if (patch.classes) writeJson(localStorage, CLASSES_KEY, patch.classes);
  listeners.forEach((l) => l());
}

/** Forget everything this device stored about the user's inbox. */
export function clearScanData() {
  try {
    sessionStorage.removeItem(SCAN_KEY);
    localStorage.removeItem(CLASSES_KEY);
  } catch {
    // Nothing to clear.
  }
  state = { ...SERVER_STATE };
  listeners.forEach((l) => l());
}

/** "Delete my Ghost Data account": scan results, AI labels and every request and its evidence. */
export function deleteEverything() {
  clearScanData();
  inboxRequests.clear();
}

class ReauthError extends Error {}

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) throw new ReauthError();
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json() as Promise<T>;
}

/** Fetch one batch, retrying once after a pause if Gmail is having a moment. */
async function fetchBatch(ids: string[], watch: Watch[]) {
  const body = { ids, watch };
  try {
    return await postJson<{ messages: ScannedMessage[] }>("/api/scan/messages", body);
  } catch (err) {
    if (err instanceof ReauthError) throw err;
    await new Promise((r) => setTimeout(r, 3000));
    return postJson<{ messages: ScannedMessage[] }>("/api/scan/messages", body);
  }
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export async function runScan() {
  const busy = getSnapshot().scan.kind;
  if (busy === "listing" || busy === "fetching") return;

  set({ scan: { kind: "listing" } });
  try {
    const { ids, recent, listed } = await postJson<{
      ids: string[];
      recent: string[];
      listed: number;
    }>("/api/scan/ids");
    const watch = watchList(inboxRequests.getSnapshot());
    const messages: ScannedMessage[] = [];
    const read = new Set<string>();
    const unread = () => ids.filter((id) => !read.has(id));
    set({ scan: { kind: "fetching", done: 0, total: ids.length } });

    async function readBatch(batch: string[]) {
      const res = await fetchBatch(batch, watch);
      messages.push(...res.messages);
      for (const id of batch) read.add(id);
      set({ scan: { kind: "fetching", done: read.size, total: read.size + unread().length } });
      return res.messages;
    }

    // One batch at a time keeps us well inside Gmail's per-user rate limit.
    let partial = false;
    try {
      // Ghost check: read every recent email (not a sample) back to the oldest request.
      if (watch.length > 0) {
        const oldest = Math.min(...watch.map((w) => w.since));
        for (let i = 0; i < recent.length; i += MAX_BATCH) {
          const got = await readBatch(recent.slice(i, i + MAX_BATCH));
          // Gmail lists newest first, so once we've reached back past the oldest request we're done.
          if (got.some((m) => m.receivedAt <= oldest)) break;
        }
      }
      for (const batch of chunk(unread(), MAX_BATCH)) await readBatch(batch);
    } catch (err) {
      // If Gmail stops us part-way, show what we have rather than nothing.
      if (err instanceof ReauthError || read.size === 0) throw err;
      partial = true;
    }
    const scanned = read.size;
    inboxRequests.addEvidence(messages);

    const summaries = groupByDomain(messages);
    set({
      scan: { kind: "done", summaries, scanned, listed, partial, finishedAt: Date.now() },
    });
    await classify(summaries);
  } catch (err) {
    if (err instanceof ReauthError) set({ scan: { kind: "reauth" } });
    else set({ scan: { kind: "error", message: err instanceof Error ? err.message : "Scan failed" } });
  }
}

/** Ask Gemini (via our API) about any domains we don't already know. */
export async function classify(summaries: ServiceSummary[]) {
  const todo = summaries.filter((s) => !getSnapshot().classes[s.domain]);
  if (todo.length === 0 || getSnapshot().classifying) return;

  set({ classifying: true });
  try {
    for (let i = 0; i < todo.length; i += CLASSIFY_BATCH) {
      const batch = todo.slice(i, i + CLASSIFY_BATCH).map((s) => ({
        domain: s.domain,
        senderNames: s.senderNames.map((n) => n.slice(0, 100)),
      }));
      const { results } = await postJson<{ results: Classification[] }>("/api/classify", {
        services: batch,
      });
      const classes = { ...getSnapshot().classes };
      for (const r of results) classes[r.domain] = r;
      set({ classes });
    }
  } catch (err) {
    // Cards still show, just without categories. A re-scan will try again.
    console.error("Classification failed", err);
  } finally {
    set({ classifying: false });
  }
}
