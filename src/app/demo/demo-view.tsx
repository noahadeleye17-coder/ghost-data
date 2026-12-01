"use client";

import { useSyncExternalStore } from "react";
import { ServiceCard } from "@/components/service-card";
import { getDemoServices } from "@/data/demo-inbox";
import type { Risk, Service } from "@/lib/types";

/*
 * The demo dates are relative to "now", so they're computed in the browser
 * only. On the server (and in the prerendered shell) we show a placeholder.
 */
let snapshot: { now: number; services: Service[] } | null = null;
function getSnapshot() {
  if (!snapshot) {
    const now = Date.now();
    snapshot = { now, services: sortForDemo(getDemoServices(now)) };
  }
  return snapshot;
}
const subscribe = () => () => {};

const RISK_ORDER: Record<Risk, number> = { high: 0, medium: 1, low: 2 };

/** Ghosts first, then other requests, then by risk and email count. */
function sortForDemo(services: Service[]): Service[] {
  const rank = (s: Service) =>
    s.request?.status === "ghost" ? 0 : s.request ? 1 : 2;
  return [...services].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      RISK_ORDER[a.risk] - RISK_ORDER[b.risk] ||
      b.emailCount - a.emailCount,
  );
}

export function DemoView() {
  const data = useSyncExternalStore(subscribe, getSnapshot, () => null);
  if (!data) return <p className="text-sm text-muted-foreground">Loading the demo inbox…</p>;

  const { now, services } = data;
  const requested = services.filter((s) => s.request);
  const stats = [
    { label: "Companies found", value: services.length },
    { label: "Requests sent", value: requested.length },
    {
      label: "Confirmed deleted",
      value: requested.filter((s) => s.request?.status === "confirmed_deleted").length,
    },
    { label: "Ghosts caught", value: requested.filter((s) => s.request?.status === "ghost").length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-muted p-4">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="font-heading text-2xl font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <ServiceCard key={s.domain} service={s} now={now} />
        ))}
      </div>
    </div>
  );
}
