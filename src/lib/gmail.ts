import "server-only";
import { isPersonalDomain, parseFromHeader, senderDomain } from "./senders";
import type { ScannedMessage } from "./types";

/*
 * Thin Gmail REST client for the gmail.metadata scope.
 *
 * Notes on that scope:
 * - `q` search is not allowed, so we list recent IDs and filter in code.
 * - We only ever ask for the From header. Dates come from internalDate,
 *   which is more reliable than the Date header. No subjects, no bodies.
 */

const API = "https://gmail.googleapis.com/gmail/v1/users/me/messages";

/** How many message fetches run at once. Keeps us under Gmail's per-user rate limit. */
const CONCURRENCY = 10;
const MAX_RETRIES = 3;

export class GmailAuthError extends Error {}

async function gmailFetch(url: string, accessToken: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (res.status === 401) throw new GmailAuthError("Gmail access expired");
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= MAX_RETRIES) return res;
    // Back off: 0.5s, 1s, 2s (plus a little jitter).
    await new Promise((r) => setTimeout(r, 500 * 2 ** attempt + Math.random() * 250));
  }
}

/** List the IDs of the user's most recent messages, newest first. */
export async function listMessageIds(accessToken: string, max: number): Promise<string[]> {
  const ids: string[] = [];
  let pageToken: string | undefined;

  while (ids.length < max) {
    const params = new URLSearchParams({
      maxResults: String(Math.min(500, max - ids.length)),
      includeSpamTrash: "false",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await gmailFetch(`${API}?${params}`, accessToken);
    if (!res.ok) throw new Error(`Gmail list failed: ${res.status}`);
    const body = (await res.json()) as {
      messages?: { id: string }[];
      nextPageToken?: string;
    };

    ids.push(...(body.messages ?? []).map((m) => m.id));
    pageToken = body.nextPageToken;
    if (!pageToken) break;
  }

  return ids;
}

async function getMessage(id: string, accessToken: string): Promise<ScannedMessage | null> {
  const url = `${API}/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From`;
  const res = await gmailFetch(url, accessToken);
  // A message can be deleted between list and get. Skip it.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gmail get failed: ${res.status}`);

  const body = (await res.json()) as {
    internalDate?: string;
    payload?: { headers?: { name: string; value: string }[] };
  };
  const from = body.payload?.headers?.find((h) => h.name.toLowerCase() === "from")?.value;
  if (!from || !body.internalDate) return null;

  const { name, email } = parseFromHeader(from);
  const domain = senderDomain(email);
  if (!domain || isPersonalDomain(domain)) return null;

  return { domain, senderName: name, receivedAt: Number(body.internalDate) };
}

/** Fetch sender + date for a batch of message IDs, a few at a time. */
export async function getMessages(ids: string[], accessToken: string): Promise<ScannedMessage[]> {
  const results: ScannedMessage[] = [];
  let next = 0;

  async function worker() {
    while (next < ids.length) {
      const id = ids[next++];
      const msg = await getMessage(id, accessToken);
      if (msg) results.push(msg);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, ids.length) }, worker));
  return results;
}
