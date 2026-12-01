"use client";

import { useSyncExternalStore } from "react";
import type { Service } from "@/lib/types";
import { getDemoServices } from "./demo-inbox";

/*
 * Demo dates are relative to "now", so they're computed in the browser only.
 * On the server (and in the prerendered shell) this returns null.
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

export function useDemoServices() {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
