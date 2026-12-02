"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { connectGmail, disconnect } from "@/app/actions";
import { DataMap } from "@/components/data-map";
import { Check, Ghost, Trash2 } from "lucide-react";
import { GhostMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { CATEGORY_PROFILE, enrich } from "@/lib/categories";
import { deleteAccount, liveRequests, withRequests } from "@/lib/request-store";
import type { Service, TrackedRequest } from "@/lib/types";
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
  // "Last seen 3 days ago" is relative to when you opened the page, not when the scan ran.
  const [now] = useState(() => Date.now());
  const req = useSyncExternalStore(
    liveRequests.subscribe,
    liveRequests.getSnapshot,
    liveRequests.getServerSnapshot,
  );
  const busy = scan.kind === "listing" || scan.kind === "fetching";

  useEffect(() => {
    void liveRequests.load();
  }, []);

  const services = useMemo(() => {
    if (scan.kind !== "done") return [];
    const scanned = scan.summaries.map((s) =>
      classes[s.domain] ? enrich(s, classes[s.domain]) : s,
    );
    // Companies you've asked, that this scan's sample happened to miss, still belong on the map.
    const seen = new Set(scanned.map((s) => s.domain));
    const missing = Object.values(req.requests)
      .filter((r) => !seen.has(r.domain))
      .map(requestOnlyService);
    // Ghost evidence can be newer than anything the scan sampled.
    return withRequests([...scanned, ...missing], req.requests).map((s) => {
      const latest = Math.max(...(s.request?.ghostEvidence ?? []).map((e) => e.receivedAt));
      return latest > s.lastSeen ? { ...s, lastSeen: latest } : s;
    });
  }, [scan, classes, req.requests]);

  const openCount = Object.values(req.requests).filter(
    (r) => r.status !== "confirmed_deleted",
  ).length;

  async function scanAndCheck() {
    await runScan();
    const open = Object.values(liveRequests.getSnapshot().requests).some(
      (r) => r.status !== "confirmed_deleted",
    );
    if (open) await liveRequests.checkGhosts();
  }

  const unclassified =
    scan.kind === "done" ? scan.summaries.filter((s) => !classes[s.domain]) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
          {email ? `Connected as ${email}` : "Connected"}
        </span>
        <form
          action={disconnect}
          onSubmit={() => {
            clearScanData();
            liveRequests.reset();
          }}
        >
          <Button type="submit" variant="ghost" size="sm" className="rounded-full">
            Disconnect
          </Button>
        </form>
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
          <Button onClick={scanAndCheck} className="h-12 rounded-full px-8 text-base">
            {scan.kind === "error" ? "Try again" : "Scan my inbox"}
          </Button>
          {scan.kind === "error" && (
            <p className="text-sm text-destructive">Something went wrong: {scan.message}</p>
          )}
          <ul className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
            <li className="rounded-full bg-muted px-3 py-1">No subjects</li>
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
            <Button variant="outline" onClick={scanAndCheck} className="h-10 rounded-full px-5">
              Re-scan
            </Button>
          </div>
          <RequestStatusLine
            error={req.error}
            openCount={openCount}
            checking={req.checking}
            lastCheckRead={req.lastCheckRead}
          />
          <DataMap services={services} now={now} requests={liveRequests} />
        </div>
      )}

      <DeleteEverything />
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

/** A data-map entry for a requested company that this scan didn't sample. */
function requestOnlyService(r: TrackedRequest): Service {
  const last = Math.max(r.sentAt, ...r.ghostEvidence.map((e) => e.receivedAt));
  return {
    domain: r.domain,
    displayName: r.displayName,
    senderNames: [r.displayName],
    emailCount: r.ghostEvidence.length,
    firstSeen: r.sentAt,
    lastSeen: last,
    category: r.category,
    ...CATEGORY_PROFILE[r.category],
  };
}

function checkMessage(checking: boolean, error: string | null, lastCheckRead: number | null) {
  const grace = "Mail in the first 3 days after a request doesn't count.";
  if (checking) return "Checking emails since your first request…";
  if (error === "reauth") return "Your Gmail access expired. Sign in again to check.";
  if (lastCheckRead !== null) return `Last check read ${lastCheckRead} emails. ${grace}`;
  return grace;
}

function RequestStatusLine({
  error,
  openCount,
  checking,
  lastCheckRead,
}: {
  error: string | null;
  openCount: number;
  checking: boolean;
  lastCheckRead: number | null;
}) {
  if (error === "db_not_configured") {
    return (
      <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
        Request tracking isn&apos;t set up on this server yet, so deletion requests can&apos;t be
        saved. You can still draft and send them.
      </p>
    );
  }
  if (openCount === 0) return null;
  return (
    <div className="shadow-soft flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="flex size-9 items-center justify-center rounded-xl bg-muted">
          <Ghost className="size-4" aria-hidden />
        </span>
        <div>
          <p className="font-medium">
            Watching {openCount} {openCount === 1 ? "company" : "companies"} for ghosts
          </p>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {checkMessage(checking, error, lastCheckRead)}
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        onClick={() => liveRequests.checkGhosts()}
        disabled={checking}
        className="h-10 rounded-full px-5"
      >
        {checking ? "Checking…" : "Check for ghosts"}
      </Button>
    </div>
  );
}

/** "Practise what we preach": remove everything we store, then sign out. */
function DeleteEverything() {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
    } catch (err) {
      // Nothing is stored server-side if the database isn't set up, so carry on.
      if (!(err instanceof Error && err.message === "db_not_configured")) {
        setError("Couldn't delete your data. Please try again.");
        setDeleting(false);
        return;
      }
    }
    clearScanData();
    liveRequests.reset();
    await disconnect();
  }

  return (
    <section className="mt-6 flex flex-col gap-3 rounded-3xl border border-dashed border-border p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
          <Trash2 className="size-4" aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">Delete everything Ghost Data has about you</h2>
          <p className="text-sm text-muted-foreground">
            Removes your deletion requests and ghost evidence from our database, clears this
            browser, and signs you out. It can&apos;t be undone.
          </p>
        </div>
      </div>
      {!confirming ? (
        <Button
          variant="outline"
          onClick={() => setConfirming(true)}
          className="h-10 self-start rounded-full px-5"
        >
          Delete my data
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="destructive"
            onClick={run}
            disabled={deleting}
            className="h-10 rounded-full px-5"
          >
            {deleting ? "Deleting…" : "Yes, delete everything"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setConfirming(false)}
            disabled={deleting}
            className="h-10 rounded-full px-5"
          >
            Cancel
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
