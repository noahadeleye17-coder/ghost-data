"use client";

import { useSyncExternalStore } from "react";
import { DataMap } from "@/components/data-map";
import { getDemoServices } from "@/data/demo-inbox";
import type { Service } from "@/lib/types";

/*
 * The demo dates are relative to "now", so they're computed in the browser
 * only. On the server (and in the prerendered shell) we show a placeholder.
 */
let snapshot: { now: number; services: Service[] } | null = null;
function getSnapshot() {
  if (!snapshot) {
    const now = Date.now();
    snapshot = { now, services: getDemoServices(now) };
  }
  return snapshot;
}
const subscribe = () => () => {};

export function DemoView() {
  const data = useSyncExternalStore(subscribe, getSnapshot, () => null);
  if (!data) return <p className="text-sm text-muted-foreground">Loading the demo inbox…</p>;
  return <DataMap services={data.services} now={data.now} />;
}
