"use client";

import { useSyncExternalStore } from "react";
import { createRequestStore } from "@/lib/request-store";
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

/** The seeded demo inbox, with its requests as the story starts. */
export function useDemoServices() {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

/**
 * Requests in the demo, starting from the seeded story. In memory only, so
 * visitors can send, confirm and clear freely and a refresh resets it.
 */
export const demoRequests = createRequestStore({
  initial: () =>
    Object.fromEntries(
      getSnapshot()
        .services.filter((s) => s.request)
        .map((s) => [s.domain, s.request!]),
    ),
});
