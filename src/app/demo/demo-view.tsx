"use client";

import { useMemo } from "react";
import { DataMap } from "@/components/data-map";
import { RequestActionsProvider } from "@/components/request-actions";
import { demoRequests, useDemoServices } from "@/data/use-demo-services";
import { useRequests, withRequests } from "@/lib/request-store";

export function DemoView() {
  const data = useDemoServices();
  const requests = useRequests(demoRequests);
  const services = useMemo(
    () => (data ? withRequests(data.services, requests) : []),
    [data, requests],
  );

  if (!data) return <p className="text-sm text-muted-foreground">Loading the demo inbox…</p>;
  return (
    <RequestActionsProvider store={demoRequests} user={{}}>
      <DataMap services={services} now={data.now} />
    </RequestActionsProvider>
  );
}
