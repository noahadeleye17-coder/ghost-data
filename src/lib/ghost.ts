import "server-only";
import { getMetadata, listMessagePage, mapLimited } from "./gmail";
import { parseFromHeader, senderDomain } from "./senders";
import type { GhostEvidence } from "./types";

/*
 * Ghost detection: did a company email the user after they asked it to delete
 * their data?
 *
 * We walk the inbox newest-first, reading only the sender and date, and stop
 * once we're past the earliest open request. Only for emails from a company the
 * user asked to delete their data do we also read the subject, because that
 * becomes the evidence.
 *
 * Fairness rules, so we don't accuse anyone wrongly:
 * - A grace period after each request (default 3 days): campaigns are often
 *   already scheduled, and companies get reasonable time to act.
 * - Replies about the request itself don't count.
 */

/** Most emails one check will read. Requests are recent, so this is plenty. */
const MAX_READ = 1500;
const PAGE = 100;
/** Stop after this many emails in a row older than every open request (list order isn't perfectly sorted). */
const OLD_STREAK_TO_STOP = 30;

/** Subjects that look like a reply to the deletion request, not marketing. */
const ABOUT_THE_REQUEST =
  /^\s*(re|fw|fwd)\s*:|request|delet|eras|privacy|data protection|unsubscri|ticket|case #|support/i;

export function graceMs(): number {
  // GHOST_GRACE_HOURS exists so the flow can be tested without waiting days.
  const hours = Number(process.env.GHOST_GRACE_HOURS ?? 72);
  return (Number.isFinite(hours) && hours >= 0 ? hours : 72) * 60 * 60 * 1000;
}

export interface OpenRequest {
  id: string;
  domain: string;
  sentAt: number;
}

export async function findGhosts(
  accessToken: string,
  requests: OpenRequest[],
): Promise<{ evidence: Map<string, GhostEvidence[]>; read: number }> {
  const evidence = new Map<string, GhostEvidence[]>();
  if (requests.length === 0) return { evidence, read: 0 };

  const grace = graceMs();
  // A company becomes a ghost only for mail after its request date plus the grace period.
  const countsFrom = new Map(requests.map((r) => [r.domain, r.sentAt + grace]));
  const earliest = Math.min(...requests.map((r) => r.sentAt));
  // Nothing can count yet if every request is still inside its grace period.
  if (Math.min(...countsFrom.values()) > Date.now()) return { evidence, read: 0 };

  let read = 0;
  let oldStreak = 0;
  let pageToken: string | undefined;

  while (read < MAX_READ) {
    const page = await listMessagePage(accessToken, PAGE, pageToken);
    const metas = await mapLimited(page.ids, (id) => getMetadata(id, accessToken, ["From"]));
    read += page.ids.length;

    const matches: { id: string; domain: string; from: string; receivedAt: number }[] = [];
    metas.forEach((meta, i) => {
      if (!meta) return;
      oldStreak = meta.receivedAt < earliest ? oldStreak + 1 : 0;
      const from = meta.headers.from;
      if (!from) return;
      const domain = senderDomain(parseFromHeader(from).email);
      const countFrom = domain ? countsFrom.get(domain) : undefined;
      if (domain && countFrom !== undefined && meta.receivedAt >= countFrom) {
        matches.push({ id: page.ids[i], domain, from, receivedAt: meta.receivedAt });
      }
    });

    // Only now, and only for these few emails, read the subject.
    const withSubjects = await mapLimited(matches, async (m) => {
      const meta = await getMetadata(m.id, accessToken, ["Subject"]);
      return { ...m, subject: meta?.headers.subject ?? "(no subject)" };
    });
    for (const m of withSubjects) {
      if (ABOUT_THE_REQUEST.test(m.subject)) continue;
      const list = evidence.get(m.domain) ?? [];
      list.push({ sender: m.from, subject: m.subject, receivedAt: m.receivedAt });
      evidence.set(m.domain, list);
    }

    pageToken = page.nextPageToken;
    if (!pageToken || oldStreak >= OLD_STREAK_TO_STOP) break;
  }

  // Keep the evidence short: the 5 most recent emails per company.
  for (const [domain, list] of evidence) {
    evidence.set(domain, list.sort((a, b) => b.receivedAt - a.receivedAt).slice(0, 5));
  }
  return { evidence, read };
}

