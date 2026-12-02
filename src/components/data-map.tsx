"use client";

import { Building2, Ghost, LayoutGrid, Rows3, Search, Send, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { ServiceCard } from "@/components/service-card";
import { type AnyService, isEnriched } from "@/components/service-bits";
import { ServiceTable } from "@/components/service-table";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/categories";
import type { RequestStore } from "@/lib/request-store";
import type { Category, Risk, Service } from "@/lib/types";
import { RequestDialog } from "@/components/request-dialog";
import type { OnServiceAction } from "@/components/service-actions";
import { cn } from "@/lib/utils";

type SortKey = "attention" | "emails" | "oldest" | "recent";
type View = "table" | "cards";

const SORT_LABEL: Record<SortKey, string> = {
  attention: "Needs attention",
  emails: "Most emails",
  oldest: "Oldest first",
  recent: "Most recent",
};

const RISK_ORDER: Record<Risk, number> = { high: 0, medium: 1, low: 2 };

/** Ghosts, then open requests, then by risk, then by email count. */
function attentionRank(s: AnyService): number[] {
  if (!isEnriched(s)) return [3, 3, -s.emailCount];
  const req = s.request?.status === "ghost" ? 0 : s.request?.status === "requested" ? 1 : 2;
  return [req, RISK_ORDER[s.risk], -s.emailCount];
}

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

const SORTERS: Record<SortKey, (a: AnyService, b: AnyService) => number> = {
  attention: (a, b) => compare(attentionRank(a), attentionRank(b)),
  emails: (a, b) => b.emailCount - a.emailCount,
  oldest: (a, b) => a.firstSeen - b.firstSeen,
  recent: (a, b) => b.lastSeen - a.lastSeen,
};

export function sortByAttention<T extends AnyService>(services: T[]): T[] {
  return [...services].sort(SORTERS.attention);
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-8 shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors",
        active
          ? "bg-foreground text-background"
          : "border border-border bg-card text-foreground/80 hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

export function StatCards({ services }: { services: AnyService[] }) {
  const full = services.filter(isEnriched);
  const stats = [
    { label: "Companies found", value: services.length, icon: Building2 },
    { label: "High risk", value: full.filter((s) => s.risk === "high").length, icon: ShieldAlert },
    { label: "Requests sent", value: full.filter((s) => s.request).length, icon: Send },
    {
      label: "Ghosts caught",
      value: full.filter((s) => s.request?.status === "ghost").length,
      icon: Ghost,
      alert: true,
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="shadow-soft flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4"
        >
          <dt className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-lg bg-muted",
                s.alert && s.value > 0 && "bg-red-50 text-red-700",
              )}
            >
              <s.icon className="size-4" aria-hidden />
            </span>
            {s.label}
          </dt>
          <dd className="text-3xl font-semibold tabular-nums">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DataMap({
  services,
  now,
  requests,
}: {
  services: AnyService[];
  now: number;
  /** When given, companies get Request deletion / tracking buttons. */
  requests?: RequestStore;
}) {
  const [query, setQuery] = useState("");
  const [drafting, setDrafting] = useState<Service | null>(null);
  const [busyDomain, setBusyDomain] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const onAction: OnServiceAction | undefined = requests
    ? async (action, s) => {
        if (!isEnriched(s)) return;
        if (action === "draft") {
          setDrafting(s);
          return;
        }
        setBusyDomain(s.domain);
        setActionError(null);
        try {
          if (action === "confirm_deleted") await requests.setStatus(s.domain, "confirmed_deleted");
          if (action === "reopen") await requests.setStatus(s.domain, "requested");
          if (action === "undo") await requests.remove(s.domain);
        } catch {
          setActionError("Couldn't save that change. Please try again.");
        } finally {
          setBusyDomain(null);
        }
      }
    : undefined;
  const [category, setCategory] = useState<Category | "all">("all");
  const [risk, setRisk] = useState<Risk | "all">("all");
  const [sort, setSort] = useState<SortKey>("attention");
  const [view, setView] = useState<View>("table");

  const counts = useMemo(() => {
    const c = Object.fromEntries(CATEGORIES.map((k) => [k, 0])) as Record<Category, number>;
    for (const s of services) if (isEnriched(s)) c[s.category] += 1;
    return c;
  }, [services]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services
      .filter((s) => {
        if (q && !s.displayName.toLowerCase().includes(q) && !s.domain.includes(q)) return false;
        if (category !== "all" && (!isEnriched(s) || s.category !== category)) return false;
        if (risk !== "all" && (!isEnriched(s) || s.risk !== risk)) return false;
        return true;
      })
      .sort(SORTERS[sort]);
  }, [services, query, category, risk, sort]);

  const cards = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map((s) => (
        <ServiceCard
          key={s.domain}
          service={s}
          now={now}
          onAction={onAction}
          busy={busyDomain === s.domain}
        />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <StatCards services={services} />

      <div className="shadow-soft flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search companies</span>
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a company…"
              className="h-10 w-full rounded-full border border-border bg-background pr-4 pl-10 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>
          <div className="flex gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort by"
              className="h-10 flex-1 rounded-full border border-border bg-background px-4 text-sm sm:flex-none"
            >
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
                <option key={k} value={k}>
                  {SORT_LABEL[k]}
                </option>
              ))}
            </select>
            <div
              role="group"
              aria-label="View"
              className="hidden h-10 items-center rounded-full border border-border bg-background p-1 md:flex"
            >
              {(
                [
                  ["table", Rows3, "Table"],
                  ["cards", LayoutGrid, "Cards"],
                ] as const
              ).map(([v, Icon, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  aria-label={`${label} view`}
                  className={cn(
                    "flex h-8 w-9 items-center justify-center rounded-full transition-colors",
                    view === v ? "bg-foreground text-background" : "hover:bg-muted",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 sm:flex-wrap">
          <Chip active={category === "all"} onClick={() => setCategory("all")}>
            All · {services.length}
          </Chip>
          {CATEGORIES.filter((c) => counts[c] > 0).map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
              {CATEGORY_LABEL[c]} · {counts[c]}
            </Chip>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-1 text-xs text-muted-foreground">Risk</span>
          {(["all", "high", "medium", "low"] as const).map((r) => (
            <Chip key={r} active={risk === r} onClick={() => setRisk(r)}>
              {r === "all" ? "Any" : r[0].toUpperCase() + r.slice(1)}
            </Chip>
          ))}
        </div>
      </div>

      {actionError && <p className="text-sm text-destructive">{actionError}</p>}

      <p className="text-xs text-muted-foreground">
        Showing {visible.length} of {services.length}. What each company &ldquo;likely holds&rdquo;
        is an estimate based on its category.
      </p>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No companies match these filters.
        </p>
      ) : view === "table" ? (
        <>
          {/* Phones always get cards: the table needs width. */}
          <div className="hidden md:block">
            <ServiceTable
              services={visible}
              now={now}
              onAction={onAction}
              busyDomain={busyDomain}
            />
          </div>
          <div className="md:hidden">{cards}</div>
        </>
      ) : (
        cards
      )}

      {requests && (
        <RequestDialog
          service={drafting}
          onClose={() => setDrafting(null)}
          onSent={async (s) => {
            await requests.create({ domain: s.domain, displayName: s.displayName, category: s.category });
            setDrafting(null);
          }}
        />
      )}
    </div>
  );
}
