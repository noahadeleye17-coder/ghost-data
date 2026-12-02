"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { DataMap } from "@/components/data-map";
import { useDemoServices } from "@/data/use-demo-services";
import {
  createDemoRequests,
  type RequestStore,
  resetDemoRequests,
  withRequests,
} from "@/lib/request-store";
import type { Service, TrackedRequest } from "@/lib/types";

/** Seeded requests from the made-up inbox (including the 4 ghosts). */
function seededRequests(services: Service[]): TrackedRequest[] {
  return services.flatMap((s) =>
    s.request
      ? [{ ...s.request, domain: s.domain, displayName: s.displayName, category: s.category }]
      : [],
  );
}

let store: RequestStore | null = null;
function getStore(services: Service[]): RequestStore {
  store ??= createDemoRequests(() => seededRequests(services));
  return store;
}

const NOOP_STORE_STATE = {
  subscribe: () => () => {},
  getSnapshot: () => null,
};

export function DemoView() {
  const data = useDemoServices();
  const demoStore = data ? getStore(data.services) : null;
  const state = useSyncExternalStore(
    demoStore?.subscribe ?? NOOP_STORE_STATE.subscribe,
    demoStore?.getSnapshot ?? NOOP_STORE_STATE.getSnapshot,
    () => null,
  );

  useEffect(() => {
    void demoStore?.load();
  }, [demoStore]);

  const services = useMemo(
    () => (data && state ? withRequests(data.services, state.requests) : (data?.services ?? [])),
    [data, state],
  );

  if (!data || !demoStore) {
    return <p className="text-sm text-muted-foreground">Loading the demo inbox…</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <DataMap services={services} now={data.now} requests={demoStore} />
      <button
        type="button"
        onClick={() => {
          resetDemoRequests();
          void demoStore.load();
        }}
        className="self-start text-xs text-muted-foreground underline underline-offset-4"
      >
        Reset the demo
      </button>
    </div>
  );
}
