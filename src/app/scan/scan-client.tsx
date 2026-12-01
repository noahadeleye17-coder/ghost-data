"use client";

import { useMemo, useSyncExternalStore } from "react";
import { connectGmail, disconnect } from "@/app/actions";
import { DataMap } from "@/components/data-map";
import { RequestActionsProvider } from "@/components/request-actions";
import { Check } from "lucide-react";
import { GhostMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { enrich } from "@/lib/categories";
import {
  inboxRequests,
  missingRequested,
  useRequests,
  withRequests,
} from "@/lib/request-store";
import {
  classify,
  clearScanData,
  deleteEverything,
  getServerSnapshot,
  getSnapshot,
  runScan,
  subscribe,
} from "./scan-store";

export function ScanClient({ email, name }: { email: string | null; name: string | null }) {
  const { scan, classes, classifying } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const requests = useRequests(inboxRequests);
  const busy = scan.kind === "listing" || scan.kind === "fetching";

  const services = useMemo(() => {
    if (scan.kind !== "done") return [];
    const all = scan.summaries.map((s) => (classes[s.domain] ? enrich(s, classes[s.domain]) : s));
    const scanned = new Set(scan.summaries.map((s) => s.domain));
    return [...withRequests(all, requests), ...missingRequested(requests, scanned)];
  }, [scan, classes, requests]);
  const user = useMemo(() => ({ name, email }), [name, email]);

  const unclassified =
    scan.kind === "done" ? scan.summaries.filter((s) => !classes[s.domain]) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
          {email ? `Connected as ${email}` : "Connected"}
        </span>
        <div className="flex flex-wrap gap-1">
          {/* Keeps your requests on this device so ghost detection works next time. */}
          <form action={disconnect} onSubmit={clearScanData}>
            <Button type="submit" variant="ghost" size="sm" className="rounded-full">
              Disconnect
            </Button>
          </form>
          <form
            action={disconnect}
            onSubmit={(e) => {
              if (
                !confirm(
                  "Delete everything Ghost Data has stored about you, including your requests and ghost evidence? This can't be undone.",
                )
              ) {
                e.preventDefault();
                return;
              }
              deleteEverything();
            }}
          >
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="rounded-full text-destructive hover:text-destructive"
            >
              Delete my Ghost Data account
            </Button>
          </form>
        </div>
      </div>

      {(scan.kind === "idle" || scan.kind === "error") && (
        <section className="shadow-soft flex flex-col items-center gap-5 rounded-3xl border border-border/70 bg-card px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-sky-soft">
            <GhostMark className="size-7" />
          </span>
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold">Ready when you are</h2>
            <p className="max-w-md text-muted-foreground">
              We&apos;ll read the sender and date of a sample of your emails, going back years,
              then sort them into companies. It takes a few minutes.
            </p>
          </div>
          <Button onClick={runScan} className="h-12 rounded-full px-8 text-base">
            {scan.kind === "error" ? "Try again" : "Scan my inbox"}
          </Button>
          {scan.kind === "error" && (
            <p className="text-sm text-destructive">Something went wrong: {scan.message}</p>
          )}
          <ul className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
            <li className="rounded-full bg-muted px-3 py-1">Subjects only as ghost proof</li>
            <li className="rounded-full bg-muted px-3 py-1">No message content</li>
            <li className="rounded-full bg-muted px-3 py-1">Nothing sent without you</li>
          </ul>
        </section>
      )}

      {scan.kind === "reauth" && (
        <section className="shadow-soft flex flex-col items-start gap-3 rounded-3xl border border-border/70 bg-card p-6">
          <h2 className="text-lg font-semibold">Your Gmail access has expired</h2>
          <p className="text-sm text-muted-foreground">Sign in again to scan. It only takes a moment.</p>
          <form action={connectGmail}>
            <Button type="submit" className="h-11 rounded-full px-6">
              Sign in again
            </Button>
          </form>
        </section>
      )}

      {busy && (
        <ScanSteps
          step={scan.kind === "listing" ? 0 : 1}
          progress={scan.kind === "fetching" ? { done: scan.done, total: scan.total } : null}
        />
      )}

      {scan.kind === "done" && (
        <div className="flex flex-col gap-4">
          {classifying && <ScanSteps step={2} progress={null} sorting={unclassified.length} />}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="text-muted-foreground">
                Read {scan.scanned} emails sampled from your last {scan.listed}.
              </p>
              {scan.partial && (
                <p className="text-muted-foreground">
                  Gmail asked us to slow down, so this is a partial scan. Re-scan in a minute to
                  see more.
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
            <Button variant="outline" onClick={runScan} className="h-10 rounded-full px-5">
              Re-scan
            </Button>
          </div>
          <RequestActionsProvider store={inboxRequests} user={user}>
            <DataMap services={services} now={scan.finishedAt} />
          </RequestActionsProvider>
        </div>
      )}
    </div>
  );
}

const STEPS = ["Finding your emails", "Reading senders", "Sorting with AI"];

function ScanSteps({
  step,
  progress,
  sorting,
}: {
  step: number;
  progress: { done: number; total: number } | null;
  sorting?: number;
}) {
  return (
    <section
      aria-live="polite"
      className="shadow-soft flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6"
    >
      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((label, i) => {
          const state = i < step ? "done" : i === step ? "active" : "todo";
          return (
            <li key={label} className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  state === "done" && "bg-emerald-500 text-white",
                  state === "active" && "bg-foreground text-background",
                  state === "todo" && "bg-muted text-muted-foreground",
                )}
              >
                {state === "done" ? <Check className="size-4" aria-hidden /> : i + 1}
              </span>
              <span className={cn("text-sm", state === "todo" && "text-muted-foreground")}>
                {label}
                {state === "active" && <span className="sr-only"> (in progress)</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          {step === 0 && "Listing your recent emails…"}
          {step === 1 && progress && `${progress.done} of ${progress.total} emails read`}
          {step === 2 && `Sorting ${sorting ?? 0} companies. The list below fills in as it goes.`}
        </p>
        <Progress
          value={step === 1 && progress && progress.total > 0 ? (progress.done / progress.total) * 100 : null}
        />
      </div>
    </section>
  );
}
