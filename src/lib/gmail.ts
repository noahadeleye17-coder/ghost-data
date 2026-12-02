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

/**
 * How many message fetches run at once. Gmail allows ~250 quota units per user
 * per second and each get costs 5, and it also caps concurrent requests per user.
 */
const CONCURRENCY = 5;
const MAX_RETRIES = 5;

/** Gmail signals "slow down" with 403 as well as 429, using these reasons. */
const RATE_LIMIT_REASONS = new Set(["rateLimitExceeded", "userRateLimitExceeded"]);

export class GmailAuthError extends Error {}

async function errorDetails(res: Response): Promise<{ reason: string; message: string }> {
  try {
    const body = (await res.clone().json()) as {
      error?: { errors?: { reason?: string }[]; status?: string; message?: string };
    };
    return {
      reason: body.error?.errors?.[0]?.reason ?? body.error?.status ?? "unknown",
      message: body.error?.message ?? "",
    };
  } catch {
    return { reason: "unknown", message: "" };
  }
}

async function gmailFetch(url: string, accessToken: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (res.ok || res.status === 404) return res;
    if (res.status === 401) throw new GmailAuthError("Gmail access expired");

    const { reason, message } = await errorDetails(res);
    const retryable =
      res.status === 429 ||
      res.status >= 500 ||
      (res.status === 403 && RATE_LIMIT_REASONS.has(reason));
    if (!retryable || attempt >= MAX_RETRIES) {
      console.error(`Gmail ${res.status} (${reason}) after ${attempt + 1} tries: ${message}`);
      return res;
    }

    // Honour Retry-After if Gmail sends it, else back off 1s, 2s, 4s, 8s... plus jitter.
    const retryAfter = Number(res.headers.get("retry-after"));
    const delay = retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt;
    await new Promise((r) => setTimeout(r, delay + Math.random() * 300));
  }
}

/** One page of message IDs, newest first. */
export async function listMessagePage(
  accessToken: string,
  size: number,
  pageToken?: string,
): Promise<{ ids: string[]; nextPageToken?: string }> {
  const params = new URLSearchParams({
    maxResults: String(Math.min(500, size)),
    includeSpamTrash: "false",
  });
  if (pageToken) params.set("pageToken", pageToken);

  const res = await gmailFetch(`${API}?${params}`, accessToken);
  if (!res.ok) throw new Error(`Gmail list failed: ${res.status}`);
  const body = (await res.json()) as { messages?: { id: string }[]; nextPageToken?: string };
  return { ids: (body.messages ?? []).map((m) => m.id), nextPageToken: body.nextPageToken };
}

/** List the IDs of the user's most recent messages, newest first. */
export async function listMessageIds(accessToken: string, max: number): Promise<string[]> {
  const ids: string[] = [];
  let pageToken: string | undefined;
  while (ids.length < max) {
    const page = await listMessagePage(accessToken, max - ids.length, pageToken);
    ids.push(...page.ids);
    pageToken = page.nextPageToken;
    if (!pageToken) break;
  }
  return ids;
}

/** Fetch selected headers and the received time of one message. Null if it's gone. */
export async function getMetadata(
  id: string,
  accessToken: string,
  headers: string[],
): Promise<{ receivedAt: number; headers: Record<string, string> } | null> {
  const params = new URLSearchParams({ format: "metadata" });
  for (const h of headers) params.append("metadataHeaders", h);
  const res = await gmailFetch(`${API}/${encodeURIComponent(id)}?${params}`, accessToken);
  // A message can be deleted between list and get. Skip it.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gmail get failed: ${res.status}`);

  const body = (await res.json()) as {
    internalDate?: string;
    payload?: { headers?: { name: string; value: string }[] };
  };
  if (!body.internalDate) return null;
  const out: Record<string, string> = {};
  for (const h of body.payload?.headers ?? []) out[h.name.toLowerCase()] = h.value;
  return { receivedAt: Number(body.internalDate), headers: out };
}

async function getMessage(id: string, accessToken: string): Promise<ScannedMessage | null> {
  const meta = await getMetadata(id, accessToken, ["From"]);
  const from = meta?.headers.from;
  if (!meta || !from) return null;

  const { name, email } = parseFromHeader(from);
  const domain = senderDomain(email);
  if (!domain || isPersonalDomain(domain)) return null;

  return { domain, senderName: name, receivedAt: meta.receivedAt };
}

/** Run `fn` over `items` with a few in flight at once (Gmail rate limits). */
export async function mapLimited<T, R>(items: T[], fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
  return results;
}

/** Fetch sender + date for a batch of message IDs, a few at a time. */
export async function getMessages(ids: string[], accessToken: string): Promise<ScannedMessage[]> {
  const results = await mapLimited(ids, (id) => getMessage(id, accessToken));
  return results.filter((m): m is ScannedMessage => m !== null);
}
