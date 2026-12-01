"use client";

import { useMemo, useSyncExternalStore } from "react";
import { connectGmail, disconnect } from "@/app/actions";
import { DataMap } from "@/components/data-map";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { enrich } from "@/lib/categories";
import {
  classify,
  clearScanData,
  getServerSnapshot,
  getSnapshot,
  runScan,
  subscribe,
} from "./scan-store";

export function ScanClient({ email }: { email: string | null }) {
  const { scan, classes, classifying } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const busy = scan.kind === "listing" || scan.kind === "fetching";

  const services = useMemo(() => {
    if (scan.kind !== "done") return [];
    return scan.summaries.map((s) => (classes[s.domain] ? enrich(s, classes[s.domain]) : s));
  }, [scan, classes]);

  const unclassified =
    scan.kind === "done" ? scan.summaries.filter((s) => !classes[s.domain]) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>{email ? `Signed in as ${email}` : "Signed in"}</span>
        <form action={disconnect} onSubmit={clearScanData}>
          <Button type="submit" variant="ghost" size="sm">
            Disconnect
          </Button>
        </form>
      </div>

      {(scan.kind === "idle" || scan.kind === "error") && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm">
            We&apos;ll read the sender and date of a sample of your emails, going back years. Not
            the subject, not the message.
          </p>
          <Button size="lg" onClick={runScan}>
            {scan.kind === "error" ? "Try again" : "Scan my inbox"}
          </Button>
          {scan.kind === "error" && (
            <p className="text-sm text-destructive">Something went wrong: {scan.message}</p>
          )}
        </div>
      )}

      {scan.kind === "reauth" && (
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
            {scan.kind === "listing"
              ? "Finding your emails…"
              : `Reading senders: ${scan.done} of ${scan.total}`}
          </p>
          <Progress
            value={scan.kind === "fetching" && scan.total > 0 ? (scan.done / scan.total) * 100 : null}
          />
        </div>
      )}

      {scan.kind === "done" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="text-sm">
              <p>
                Read {scan.scanned} emails sampled from your last {scan.listed}.
              </p>
              {scan.partial && (
                <p className="text-muted-foreground">
                  Gmail asked us to slow down, so this is a partial scan. Re-scan in a minute to
                  see more.
                </p>
              )}
              {classifying && (
                <p className="text-muted-foreground">
                  Sorting {unclassified.length} companies with AI…
                </p>
              )}
              {!classifying && unclassified.length > 0 && (
                <button
                  type="button"
                  onClick={() => classify(scan.summaries)}
                  className="text-muted-foreground underline underline-offset-4"
                >
                  {unclassified.length} companies aren&apos;t sorted yet. Try again
                </button>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={runScan}>
              Re-scan
            </Button>
          </div>
          <DataMap services={services} now={scan.finishedAt} />
        </div>
      )}
    </div>
  );
}
