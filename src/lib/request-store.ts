"use client";

import { useSyncExternalStore } from "react";
import { applyEvidence, type Requests } from "./ghosts";
import { CATEGORY_PROFILE } from "./categories";
import type { ScannedMessage, Service } from "./types";

/*
 * Deletion requests the user has made, keyed by company domain.
 *
 * Real inbox: saved in localStorage on this device, so ghost detection still
 * works next week when they come back and re-scan. Nothing goes to a server.
 * Demo inbox: kept in memory and seeded with the demo story, so judges can
 * click around freely and a refresh resets it.
 */

export interface RequestStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): Requests;
  markRequested(service: Service): void;
  markDeleted(domain: string): void;
  undo(domain: string): void;
  addEvidence(messages: ScannedMessage[]): void;
  clear(): void;
}

const EMPTY: Requests = {};

export function createRequestStore(options: {
  storageKey?: string;
  initial?: () => Requests;
}): RequestStore {
  const { storageKey, initial } = options;
  let state: Requests | null = null;
  const listeners = new Set<() => void>();

  function load(): Requests {
    if (storageKey) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) return JSON.parse(raw) as Requests;
      } catch {
        // Blocked or corrupt storage. Start empty.
      }
    }
    return initial?.() ?? {};
  }

  function get(): Requests {
    if (!state) state = load();
    return state;
  }

  function set(next: Requests) {
    if (next === state) return;
    state = next;
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Storage full or blocked. Works until the tab closes.
      }
    }
    listeners.forEach((l) => l());
  }

  function update(domain: string, fn: (r: Requests[string]) => Requests[string] | undefined) {
    const current = get();
    const r = current[domain];
    if (!r) return;
    const next = { ...current };
    const changed = fn(r);
    if (changed) next[domain] = changed;
    else delete next[domain];
    set(next);
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: get,
    markRequested(service) {
      const { domain, displayName, category, emailCount, firstSeen, lastSeen } = service;
      set({
        ...get(),
        [domain]: {
          sentAt: Date.now(),
          status: "requested",
          ghostEvidence: [],
          company: { displayName, category, emailCount, firstSeen, lastSeen },
        },
      });
    },
    markDeleted(domain) {
      update(domain, (r) => ({ ...r, status: "confirmed_deleted", confirmedAt: Date.now() }));
    },
    undo(domain) {
      update(domain, () => undefined);
    },
    addEvidence(messages) {
      set(applyEvidence(get(), messages));
    },
    clear() {
      if (storageKey) {
        try {
          localStorage.removeItem(storageKey);
        } catch {
          // Nothing to clear.
        }
      }
      state = {};
      listeners.forEach((l) => l());
    },
  };
}

export function useRequests(store: RequestStore): Requests {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY);
}

/** The signed-in user's real requests. */
export const inboxRequests = createRequestStore({ storageKey: "ghostdata:requests:v1" });

/**
 * Companies you've asked to delete your data that this scan didn't turn up,
 * usually because they stopped emailing you (the outcome you wanted). Shown
 * from what we saved at request time so they don't vanish from the map.
 */
export function missingRequested(requests: Requests, scanned: Set<string>): Service[] {
  return Object.entries(requests).flatMap(([domain, request]) => {
    if (scanned.has(domain) || !request.company) return [];
    const { company } = request;
    return [
      {
        domain,
        ...company,
        senderNames: [company.displayName],
        ...CATEGORY_PROFILE[company.category],
        request,
      },
    ];
  });
}

/** Put each company's current request (or none) onto its card. */
export function withRequests<T extends { domain: string }>(
  services: T[],
  requests: Requests,
): T[] {
  return services.map((s) => {
    if (!("category" in s)) return s; // Not sorted yet. Can't request until it is.
    return { ...s, request: requests[s.domain] };
  });
}
