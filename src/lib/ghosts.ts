import type { DeletionRequest, GhostEvidence, ScannedMessage } from "./types";

/*
 * Ghost detection: a company is a ghost if it emails you after you asked it
 * to delete your data (or after you marked it as deleted).
 *
 * Pure functions, shared by the browser (to decide) and the server (to know
 * which subjects it's allowed to pass back).
 */

export type Requests = Record<string, DeletionRequest>;

export interface Watch {
  domain: string;
  /** Mail from this domain after this time (epoch ms) counts as evidence. */
  since: number;
}

/** Most pieces of evidence kept per company. The newest win. */
const MAX_EVIDENCE = 10;

/** Domains to look out for on a re-scan, and from when. */
export function watchList(requests: Requests): Watch[] {
  return Object.entries(requests).map(([domain, r]) => ({
    domain,
    since: r.confirmedAt ?? r.sentAt,
  }));
}

/**
 * Replies to the deletion request itself ("Re: Request to delete my data",
 * "We've received your privacy request") are the company doing the right
 * thing, not ghosting. We can only see subjects, so this is a best guess.
 */
const REPLY_PATTERN =
  /^\s*(re|aw|sv)\s*:|delet|erase|erasure|data (protection|request|subject)|privacy|close (your|my) account|account (closure|deletion)|unsubscri/i;

export function isLikelyReply(subject: string): boolean {
  return REPLY_PATTERN.test(subject);
}

/**
 * Fold freshly scanned messages into the stored requests. Returns the same
 * object if nothing changed, so callers can skip a save.
 */
export function applyEvidence(requests: Requests, messages: ScannedMessage[]): Requests {
  const watches = new Map(watchList(requests).map((w) => [w.domain, w.since]));
  const found = new Map<string, GhostEvidence[]>();

  for (const m of messages) {
    const since = watches.get(m.domain);
    if (since === undefined || m.receivedAt <= since || !m.evidence) continue;
    if (isLikelyReply(m.evidence.subject)) continue;
    const list = found.get(m.domain) ?? [];
    list.push({ sender: m.evidence.sender, subject: m.evidence.subject, receivedAt: m.receivedAt });
    found.set(m.domain, list);
  }
  if (found.size === 0) return requests;

  const next = { ...requests };
  for (const [domain, fresh] of found) {
    const r = next[domain];
    const seen = new Set(r.ghostEvidence.map((e) => `${e.receivedAt}|${e.subject}`));
    const merged = [
      ...r.ghostEvidence,
      ...fresh.filter((e) => !seen.has(`${e.receivedAt}|${e.subject}`)),
    ]
      .sort((a, b) => a.receivedAt - b.receivedAt)
      .slice(-MAX_EVIDENCE);
    next[domain] = { ...r, status: "ghost", ghostEvidence: merged };
  }
  return next;
}
