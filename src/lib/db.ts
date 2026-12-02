import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Category, GhostEvidence, RequestStatus, TrackedRequest } from "./types";

/*
 * Server-only Supabase access with the service role key (bypasses RLS).
 * Every function takes the caller's userId and scopes every query to it,
 * so one user can never touch another's rows.
 */

export class DbNotConfiguredError extends Error {}

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new DbNotConfiguredError("Supabase is not configured");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}

interface RequestRow {
  id: string;
  domain: string;
  display_name: string;
  category: Category;
  sent_at: string;
  status: RequestStatus;
  ghost_evidence: { sender: string; subject: string; received_at: string }[];
}

function toTracked(r: RequestRow): TrackedRequest {
  return {
    domain: r.domain,
    displayName: r.display_name,
    category: r.category,
    sentAt: Date.parse(r.sent_at),
    status: r.status,
    ghostEvidence: (r.ghost_evidence ?? [])
      .map((e) => ({ sender: e.sender, subject: e.subject, receivedAt: Date.parse(e.received_at) }))
      .sort((a, b) => a.receivedAt - b.receivedAt),
  };
}

const SELECT = "id, domain, display_name, category, sent_at, status, ghost_evidence(sender, subject, received_at)";

export async function listRequests(userId: string): Promise<TrackedRequest[]> {
  const rows = check(
    await db().from("requests").select(SELECT).eq("user_id", userId).order("sent_at"),
  ) as unknown as RequestRow[];
  return rows.map(toTracked);
}

/** Record that the user sent a request. If one already exists for this company, keep it. */
export async function createRequest(
  userId: string,
  input: { domain: string; displayName: string; category: Category },
): Promise<void> {
  check(await db().from("users").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true }));
  check(
    await db().from("requests").upsert(
      {
        user_id: userId,
        domain: input.domain,
        display_name: input.displayName,
        category: input.category,
      },
      { onConflict: "user_id,domain", ignoreDuplicates: true },
    ),
  );
}

export async function setStatus(userId: string, domain: string, status: RequestStatus) {
  check(
    await db()
      .from("requests")
      .update({ status, status_changed_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("domain", domain),
  );
}

/** Undo a request (evidence goes with it). */
export async function deleteRequest(userId: string, domain: string) {
  check(await db().from("requests").delete().eq("user_id", userId).eq("domain", domain));
}

/** Delete the user and, by cascade, every request and piece of evidence. */
export async function deleteUser(userId: string) {
  check(await db().from("users").delete().eq("id", userId));
}

/** Open requests (not confirmed deleted), for ghost checking. */
export async function openRequests(userId: string): Promise<(TrackedRequest & { id: string })[]> {
  const rows = check(
    await db()
      .from("requests")
      .select(SELECT)
      .eq("user_id", userId)
      .neq("status", "confirmed_deleted"),
  ) as unknown as RequestRow[];
  return rows.map((r) => ({ ...toTracked(r), id: r.id }));
}

/** Store evidence for a request and flag it as a ghost. Duplicate emails are ignored. */
export async function recordGhost(userId: string, requestId: string, evidence: GhostEvidence[]) {
  if (evidence.length > 0) {
    check(
      await db()
        .from("ghost_evidence")
        .upsert(
          evidence.map((e) => ({
            request_id: requestId,
            sender: e.sender.slice(0, 200),
            subject: e.subject.slice(0, 300),
            received_at: new Date(e.receivedAt).toISOString(),
          })),
          { onConflict: "request_id,received_at", ignoreDuplicates: true },
        ),
    );
  }
  check(
    await db()
      .from("requests")
      .update({ status: "ghost", status_changed_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("id", requestId)
      .eq("status", "requested"),
  );
}

export async function markChecked(userId: string) {
  check(
    await db()
      .from("requests")
      .update({ last_checked_at: new Date().toISOString() })
      .eq("user_id", userId),
  );
}
