"use client";

import type { Category, RequestStatus, TrackedRequest } from "./types";

/*
 * Client-side store for deletion requests, read with useSyncExternalStore.
 *
 * Two backends behind one interface:
 * - "live": the signed-in user's requests in Supabase, via our API
 * - "demo": made-up requests kept in this browser only, so the demo works
 *   without signing in
 */

export interface RequestsState {
  requests: Record<string, TrackedRequest>;
  loaded: boolean;
  /** "db_not_configured", "signin", "reauth" or a message. */
  error: string | null;
  checking: boolean;
  /** Emails read by the last ghost check, for the status line. */
  lastCheckRead: number | null;
}

export interface NewRequest {
  domain: string;
  displayName: string;
  category: Category;
}

export interface RequestStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): RequestsState;
  getServerSnapshot(): RequestsState;
  load(): Promise<void>;
  create(input: NewRequest): Promise<void>;
  setStatus(domain: string, status: Exclude<RequestStatus, "ghost">): Promise<void>;
  remove(domain: string): Promise<void>;
  checkGhosts(): Promise<void>;
  reset(): void;
}

const EMPTY: RequestsState = {
  requests: {},
  loaded: false,
  error: null,
  checking: false,
  lastCheckRead: null,
};

function createStore(backend: {
  list(): Promise<TrackedRequest[]>;
  create(input: NewRequest): Promise<TrackedRequest[]>;
  setStatus(domain: string, status: RequestStatus): Promise<TrackedRequest[]>;
  remove(domain: string): Promise<TrackedRequest[]>;
  checkGhosts(): Promise<{ requests: TrackedRequest[]; read: number }>;
}): RequestStore {
  let state: RequestsState = EMPTY;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const set = (patch: Partial<RequestsState>) => {
    state = { ...state, ...patch };
    emit();
  };
  const toMap = (list: TrackedRequest[]) => Object.fromEntries(list.map((r) => [r.domain, r]));
  const run = async (fn: () => Promise<TrackedRequest[]>) => {
    try {
      set({ requests: toMap(await fn()), loaded: true, error: null });
    } catch (err) {
      set({ loaded: true, error: err instanceof Error ? err.message : "Something went wrong" });
      throw err;
    }
  };

  return {
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSnapshot: () => state,
    getServerSnapshot: () => EMPTY,
    load: () => run(backend.list).catch(() => {}),
    create: (input) => run(() => backend.create(input)),
    setStatus: (domain, status) => run(() => backend.setStatus(domain, status)),
    remove: (domain) => run(() => backend.remove(domain)),
    async checkGhosts() {
      if (state.checking) return;
      set({ checking: true });
      try {
        const { requests, read } = await backend.checkGhosts();
        set({ requests: toMap(requests), lastCheckRead: read, error: null });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : "Ghost check failed" });
      } finally {
        set({ checking: false });
      }
    },
    reset() {
      state = EMPTY;
      emit();
    },
  };
}

// ---- Live backend (Supabase via our API) ----

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body;
}

type ListResponse = { requests: TrackedRequest[] };

export const liveRequests = createStore({
  list: async () => (await api<ListResponse>("/api/requests")).requests,
  create: async (input) =>
    (await api<ListResponse>("/api/requests", { method: "POST", body: JSON.stringify(input) }))
      .requests,
  setStatus: async (domain, status) =>
    (
      await api<ListResponse>(`/api/requests/${encodeURIComponent(domain)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      })
    ).requests,
  remove: async (domain) =>
    (await api<ListResponse>(`/api/requests/${encodeURIComponent(domain)}`, { method: "DELETE" }))
      .requests,
  checkGhosts: () => api<ListResponse & { read: number }>("/api/ghost-check", { method: "POST" }),
});

/** Delete everything the server stores about the user. */
export async function deleteAccount(): Promise<void> {
  await api("/api/account", { method: "DELETE" });
}

// ---- Demo backend (this browser only) ----

const DEMO_KEY = "ghostdata:demo-requests:v1";

/**
 * Demo changes are stored as overrides on top of the seeded demo requests:
 * a request object, or null for "removed".
 */
type Overrides = Record<string, TrackedRequest | null>;

function readOverrides(): Overrides {
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY) ?? "{}") as Overrides;
  } catch {
    return {};
  }
}

function writeOverrides(o: Overrides) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(o));
  } catch {
    // Private mode: demo changes just won't survive a refresh.
  }
}

export function createDemoRequests(seeded: () => TrackedRequest[]): RequestStore {
  const merged = (): TrackedRequest[] => {
    const o = readOverrides();
    const base = Object.fromEntries(seeded().map((r) => [r.domain, r]));
    for (const [domain, r] of Object.entries(o)) {
      if (r === null) delete base[domain];
      else base[domain] = r;
    }
    return Object.values(base);
  };
  const change = (domain: string, value: TrackedRequest | null) => {
    writeOverrides({ ...readOverrides(), [domain]: value });
    return merged();
  };
  const current = (domain: string) => merged().find((r) => r.domain === domain);

  return createStore({
    list: async () => merged(),
    create: async (input) =>
      change(input.domain, { ...input, sentAt: Date.now(), status: "requested", ghostEvidence: [] }),
    setStatus: async (domain, status) => {
      const r = current(domain);
      return r ? change(domain, { ...r, status }) : merged();
    },
    remove: async (domain) => change(domain, null),
    checkGhosts: async () => ({ requests: merged(), read: 0 }),
  });
}

export function resetDemoRequests() {
  try {
    localStorage.removeItem(DEMO_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Put each company's request (if any) onto its data-map entry, replacing any old one. */
export function withRequests<T extends { domain: string }>(
  services: T[],
  requests: Record<string, TrackedRequest>,
): (T & { request?: TrackedRequest })[] {
  return services.map((s) => ({ ...s, request: requests[s.domain] }));
}
