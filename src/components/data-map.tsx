"use client";

import { useMemo, useState } from "react";
import { ServiceCard } from "@/components/service-card";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/categories";
import type { Category, Risk, Service, ServiceSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type AnyService = ServiceSummary | Service;
type SortKey = "attention" | "emails" | "oldest" | "recent";

const SORT_LABEL: Record<SortKey, string> = {
  attention: "Needs attention",
  emails: "Most emails",
  oldest: "Oldest first",
  recent: "Most recent",
};

const RISK_ORDER: Record<Risk, number> = { high: 0, medium: 1, low: 2 };

function enriched(s: AnyService): s is Service {
  return "category" in s;
}

/** Ghosts, then open requests, then by risk, then by email count. */
function attentionRank(s: AnyService): number[] {
  if (!enriched(s)) return [3, 3, -s.emailCount];
  const req = s.request?.status === "ghost" ? 0 : s.request?.status === "requested" ? 1 : 2;
  return [req, RISK_ORDER[s.risk], -s.emailCount];
}

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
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
        "h-7 shrink-0 rounded-full border px-3 text-xs font-medium transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-background hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

export function DataMap({ services, now }: { services: AnyService[]; now: number }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const [risk, setRisk] = useState<Risk | "all">("all");
  const [sort, setSort] = useState<SortKey>("attention");

  const stats = useMemo(() => {
    const full = services.filter(enriched);
    return [
      { label: "Companies found", value: services.length },
      { label: "High risk", value: full.filter((s) => s.risk === "high").length },
      { label: "Requests sent", value: full.filter((s) => s.request).length },
      { label: "Ghosts caught", value: full.filter((s) => s.request?.status === "ghost").length },
    ];
  }, [services]);

  const counts = useMemo(() => {
    const c = Object.fromEntries(CATEGORIES.map((k) => [k, 0])) as Record<Category, number>;
    for (const s of services) if (enriched(s)) c[s.category] += 1;
    return c;
  }, [services]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = services.filter((s) => {
      if (q && !s.displayName.toLowerCase().includes(q) && !s.domain.includes(q)) return false;
      if (category !== "all" && (!enriched(s) || s.category !== category)) return false;
      if (risk !== "all" && (!enriched(s) || s.risk !== risk)) return false;
      return true;
    });
    const by: Record<SortKey, (a: AnyService, b: AnyService) => number> = {
      attention: (a, b) => compare(attentionRank(a), attentionRank(b)),
      emails: (a, b) => b.emailCount - a.emailCount,
      oldest: (a, b) => a.firstSeen - b.firstSeen,
      recent: (a, b) => b.lastSeen - a.lastSeen,
    };
    return list.sort(by[sort]);
  }, [services, query, category, risk, sort]);

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-muted p-4">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="font-heading text-2xl font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies"
            aria-label="Search companies"
            className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort by"
            className="h-9 rounded-lg border border-border bg-background px-2 text-sm"
          >
            {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
              <option key={k} value={k}>
                {SORT_LABEL[k]}
              </option>
            ))}
          </select>
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip active={category === "all"} onClick={() => setCategory("all")}>
            All
          </Chip>
          {CATEGORIES.filter((c) => counts[c] > 0).map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
              {CATEGORY_LABEL[c]} · {counts[c]}
            </Chip>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Risk</span>
          {(["all", "high", "medium", "low"] as const).map((r) => (
            <Chip key={r} active={risk === r} onClick={() => setRisk(r)}>
              {r === "all" ? "Any" : r[0].toUpperCase() + r.slice(1)}
            </Chip>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {visible.length} of {services.length}. What each company &ldquo;likely holds&rdquo;
        is an estimate based on its category.
      </p>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No companies match these filters.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((s) => (
            <ServiceCard key={s.domain} service={s} now={now} />
          ))}
        </div>
      )}
    </div>
  );
}
