"use client";

import { ChevronDown } from "lucide-react";
import { Fragment, useState } from "react";
import { formatDate, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { type OnServiceAction, ServiceActions } from "./service-actions";
import { GhostEvidence } from "./service-card";
import {
  type AnyService,
  Avatar,
  CategoryPill,
  isEnriched,
  RiskPill,
  StatusPill,
} from "./service-bits";

/**
 * Dense view for many companies. Click a row to see what they likely hold and,
 * for ghosts, the evidence. `compact` drops columns for the landing-page preview.
 */
export function ServiceTable({
  services,
  now,
  compact = false,
  onAction,
  busyDomain,
}: {
  services: AnyService[];
  now: number;
  compact?: boolean;
  onAction?: OnServiceAction;
  busyDomain?: string | null;
}) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="shadow-soft overflow-hidden rounded-2xl border border-border/70 bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Company</th>
            <th className="px-3 py-3 font-medium">Category</th>
            <th className="px-3 py-3 font-medium">Risk</th>
            {!compact && <th className="px-3 py-3 text-right font-medium">Emails</th>}
            <th className="px-3 py-3 font-medium">Last seen</th>
            <th className="px-3 py-3 font-medium">Status</th>
            {!compact && <th className="w-10" aria-label="Details" />}
          </tr>
        </thead>
        <tbody>
          {services.map((s) => {
            const full = isEnriched(s) ? s : null;
            const isGhost = full?.request?.status === "ghost";
            const expanded = open === s.domain;
            const toggle = () => setOpen(expanded ? null : s.domain);
            return (
              <Fragment key={s.domain}>
                <tr
                  onClick={compact ? undefined : toggle}
                  className={cn(
                    "border-t border-border/60 transition-colors",
                    !compact && "cursor-pointer hover:bg-muted/40",
                    isGhost && "bg-red-50/60 hover:bg-red-50",
                  )}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={s.displayName} className="size-8 rounded-lg text-sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{s.displayName}</p>
                        <p className="truncate text-xs text-muted-foreground">{s.domain}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    {full ? (
                      <CategoryPill category={full.category} />
                    ) : (
                      <span className="text-xs text-muted-foreground">Sorting…</span>
                    )}
                  </td>
                  <td className="px-3 py-3">{full && <RiskPill risk={full.risk} />}</td>
                  {!compact && (
                    <td className="px-3 py-3 text-right tabular-nums">{s.emailCount}</td>
                  )}
                  <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                    {timeAgo(s.lastSeen, now)}
                  </td>
                  <td className="px-3 py-3">
                    {full?.request ? (
                      <StatusPill status={full.request.status} />
                    ) : onAction && full ? (
                      <ServiceActions
                        service={s}
                        onAction={onAction}
                        busy={busyDomain === s.domain}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">Not requested</span>
                    )}
                  </td>
                  {!compact && (
                    <td className="pr-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle();
                        }}
                        aria-expanded={expanded}
                        aria-label={`${expanded ? "Hide" : "Show"} details for ${s.displayName}`}
                        className="flex size-8 items-center justify-center rounded-full hover:bg-muted"
                      >
                        <ChevronDown
                          className={cn("size-4 transition-transform", expanded && "rotate-180")}
                        />
                      </button>
                    </td>
                  )}
                </tr>
                {expanded && (
                  <tr className={cn(isGhost && "bg-red-50/60")}>
                    <td colSpan={7} className="px-4 pb-4">
                      <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4 text-xs sm:flex-row sm:gap-8">
                        <dl className="grid shrink-0 grid-cols-2 gap-x-6 gap-y-2">
                          <dt className="text-muted-foreground">First seen</dt>
                          <dd>{formatDate(s.firstSeen)}</dd>
                          <dt className="text-muted-foreground">Emails</dt>
                          <dd>{s.emailCount}</dd>
                          {full?.request && (
                            <>
                              <dt className="text-muted-foreground">Requested</dt>
                              <dd>{formatDate(full.request.sentAt)}</dd>
                            </>
                          )}
                        </dl>
                        <div className="flex flex-1 flex-col gap-3">
                          {full && (
                            <div>
                              <p className="text-muted-foreground">Likely holds (estimate)</p>
                              <p>{full.estDataHeld.join(", ")}</p>
                            </div>
                          )}
                          <GhostEvidence service={s} />
                          {onAction && full?.request && (
                            <ServiceActions
                              service={s}
                              onAction={onAction}
                              busy={busyDomain === s.domain}
                            />
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
