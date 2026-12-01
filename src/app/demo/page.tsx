import type { Metadata } from "next";
import { DemoView } from "./demo-view";

export const metadata: Metadata = { title: "Demo · Ghost Data" };

export default function DemoPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Demo data map</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          This is a made-up inbox. Every company here is fictional. It shows what Ghost Data finds,
          including companies that kept emailing after being asked to delete someone&apos;s data.
        </p>
      </div>
      <DemoView />
    </main>
  );
}
