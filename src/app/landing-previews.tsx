"use client";

import { sortByAttention, StatCards } from "@/components/data-map";
import { Avatar, CategoryPill, RiskPill } from "@/components/service-bits";
import { ServiceCard } from "@/components/service-card";
import { ServiceTable } from "@/components/service-table";
import { useDemoServices } from "@/data/use-demo-services";

/*
 * Landing-page visuals built from the real components and the made-up demo
 * inbox, so the marketing always matches the product.
 */

function Placeholder({ className }: { className: string }) {
  return <div aria-hidden className={`animate-pulse rounded-2xl bg-white/50 ${className}`} />;
}

/** The "app window" under the hero headline. */
export function HeroPreview() {
  const data = useDemoServices();
  return (
    <div className="shadow-soft mx-auto w-full max-w-5xl rounded-[28px] border border-white/70 bg-white/55 p-2 backdrop-blur-sm sm:p-3">
      <div className="flex flex-col gap-4 rounded-[22px] bg-background p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold">Your data map</p>
            <p className="text-xs text-muted-foreground">Demo inbox · made-up companies</p>
          </div>
          {data && (
            <span className="shrink-0 rounded-full bg-red-50 px-3 py-1 text-xs font-medium whitespace-nowrap text-red-700">
              {data.services.filter((s) => s.request?.status === "ghost").length} ghosts caught
            </span>
          )}
        </div>
        {!data ? (
          <Placeholder className="h-80" />
        ) : (
          <>
            <StatCards services={data.services} />
            <div className="hidden md:block">
              <ServiceTable
                services={sortByAttention(data.services).slice(0, 5)}
                now={data.now}
                compact
              />
            </div>
            <div className="flex flex-col gap-3 md:hidden">
              {sortByAttention(data.services)
                .slice(0, 2)
                .map((s) => (
                  <ServiceCard key={s.domain} service={s} now={data.now} />
                ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** A short list of companies with category and risk, for the "Find" section. */
export function FindPreview() {
  const data = useDemoServices();
  if (!data) return <Placeholder className="h-72" />;
  const picks = ["cashdash.demo", "goalrush.demo", "marketmama.demo", "uniportal.demo", "techbrief.demo"];
  const rows = picks
    .map((d) => data.services.find((s) => s.domain === d))
    .filter((s) => s !== undefined);
  return (
    <ul className="shadow-soft flex flex-col divide-y divide-border/60 rounded-2xl border border-border/70 bg-card">
      {rows.map((s) => (
        <li key={s.domain} className="flex items-center gap-3 px-4 py-3">
          <Avatar name={s.displayName} className="size-9 rounded-lg text-sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{s.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{s.emailCount} emails</p>
          </div>
          <div className="hidden sm:block">
            <CategoryPill category={s.category} />
          </div>
          <RiskPill risk={s.risk} />
        </li>
      ))}
    </ul>
  );
}

/** One real ghost card, evidence and all. */
export function GhostPreview() {
  const data = useDemoServices();
  if (!data) return <Placeholder className="h-96" />;
  const ghost = data.services.find((s) => s.domain === "luckyspin.demo");
  return ghost ? <ServiceCard service={ghost} now={data.now} /> : null;
}
