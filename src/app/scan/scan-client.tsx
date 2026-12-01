"use client";

import { useState } from "react";
import { connectGmail, disconnect } from "@/app/actions";
import { ServiceCard } from "@/components/service-card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { MAX_BATCH } from "@/lib/scan-config";
import { groupByDomain } from "@/lib/senders";
import type { ScannedMessage, ServiceSummary } from "@/lib/types";

type State =
  | { kind: "idle" }
  | { kind: "listing" }
  | { kind: "fetching"; done: number; total: number }
  | {
      kind: "done";
      services: ServiceSummary[];
      scanned: number;
      partial: boolean;
      finishedAt: number;
    }
  | { kind: "reauth" }
  | { kind: "error"; message: string };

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
async function fetchBatch(ids: string[]) {
  try {
    return await postJson<{ messages: ScannedMessage[] }>("/api/scan/messages", { ids });
  } catch (err) {
    if (err instanceof ReauthError) throw err;
    await new Promise((r) => setTimeout(r, 3000));
    return postJson<{ messages: ScannedMessage[] }>("/api/scan/messages", { ids });
  }
}

export function ScanClient({ email }: { email: string | null }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = state.kind === "listing" || state.kind === "fetching";

  async function runScan() {
    setState({ kind: "listing" });
    try {
      const { ids } = await postJson<{ ids: string[] }>("/api/scan/ids");
      const messages: ScannedMessage[] = [];
      setState({ kind: "fetching", done: 0, total: ids.length });

      // One batch at a time keeps us well inside Gmail's per-user rate limit.
      let scanned = 0;
      let partial = false;
      for (let i = 0; i < ids.length; i += MAX_BATCH) {
        const batch = ids.slice(i, i + MAX_BATCH);
        try {
          const res = await fetchBatch(batch);
          messages.push(...res.messages);
        } catch (err) {
          // If Gmail stops us part-way, show what we have rather than nothing.
          if (err instanceof ReauthError || scanned === 0) throw err;
          partial = true;
          break;
        }
        scanned += batch.length;
        setState({ kind: "fetching", done: scanned, total: ids.length });
      }

      setState({
        kind: "done",
        services: groupByDomain(messages),
        scanned,
        partial,
        finishedAt: Date.now(),
      });
    } catch (err) {
      if (err instanceof ReauthError) setState({ kind: "reauth" });
      else setState({ kind: "error", message: err instanceof Error ? err.message : "Scan failed" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>{email ? `Signed in as ${email}` : "Signed in"}</span>
        <form action={disconnect}>
          <Button type="submit" variant="ghost" size="sm">
            Disconnect
          </Button>
        </form>
      </div>

      {(state.kind === "idle" || state.kind === "error") && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm">
            We&apos;ll read the sender and date of your recent emails. Not the subject, not the
            message.
          </p>
          <Button size="lg" onClick={runScan} disabled={busy}>
            {state.kind === "error" ? "Try again" : "Scan my inbox"}
          </Button>
          {state.kind === "error" && (
            <p className="text-sm text-destructive">Something went wrong: {state.message}</p>
          )}
        </div>
      )}

      {state.kind === "reauth" && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm">Your Gmail access has expired. Please sign in again to scan.</p>
          <form action={connectGmail}>
            <Button type="submit">Sign in again</Button>
          </form>
        </div>
      )}

      {busy && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">
            {state.kind === "listing"
              ? "Finding your recent emails…"
              : `Reading senders: ${state.done} of ${state.total}`}
          </p>
          <Progress
            value={state.kind === "fetching" && state.total > 0 ? (state.done / state.total) * 100 : null}
          />
        </div>
      )}

      {state.kind === "done" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm">
              Found <strong>{state.services.length}</strong> companies across{" "}
              your {state.scanned} most recent emails.
              {state.partial && (
                <span className="block text-muted-foreground">
                  Gmail asked us to slow down, so this is a partial scan. Re-scan in a minute to
                  see more.
                </span>
              )}
            </p>
            <Button variant="outline" size="sm" onClick={runScan}>
              Re-scan
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.services.map((s) => (
              <ServiceCard key={s.domain} service={s} now={state.finishedAt} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
