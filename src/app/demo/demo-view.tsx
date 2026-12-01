"use client";

import { DataMap } from "@/components/data-map";
import { useDemoServices } from "@/data/use-demo-services";

export function DemoView() {
  const data = useDemoServices();
  if (!data) return <p className="text-sm text-muted-foreground">Loading the demo inbox…</p>;
  return <DataMap services={data.services} now={data.now} />;
}
