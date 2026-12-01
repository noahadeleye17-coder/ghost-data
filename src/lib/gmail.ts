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
