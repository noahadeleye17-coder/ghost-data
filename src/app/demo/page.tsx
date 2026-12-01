import type { Metadata } from "next";
import { AppPage } from "@/components/app-page";
import { DemoView } from "./demo-view";

export const metadata: Metadata = { title: "Demo · Ghost Data" };

export default function DemoPage() {
  return (
    <AppPage
      eyebrow="Demo inbox"
      title="See it in action"
      description={
        <p>
          A made-up inbox where every company is fictional. It shows what Ghost Data finds,
          including four companies that kept emailing after being asked to delete someone&apos;s
          data. Click any row for details.
        </p>
      }
    >
      <DemoView />
    </AppPage>
  );
}
