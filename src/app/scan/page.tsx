import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { connectGmail } from "@/app/actions";
import { AppPage } from "@/components/app-page";
import { Button } from "@/components/ui/button";
import { ScanClient } from "./scan-client";

export const metadata: Metadata = { title: "Scan your inbox · Ghost Data" };

export default function ScanPage() {
  return (
    <AppPage
      eyebrow="Your inbox"
      title="Your data map"
      description="Every company that's emailed you, sorted by how much they likely know about you."
    >
      {/* The session read must stream in behind a boundary (Cache Components). */}
      <Suspense fallback={<p className="text-sm text-muted-foreground">Checking your sign-in…</p>}>
        <ScanGate />
      </Suspense>
    </AppPage>
  );
}

async function ScanGate() {
  // Auth.js touches crypto before it reads cookies, so mark this as request-time first.
  await connection();
  const session = await auth();
  if (!session) redirect("/");

  if (!session.hasGmail) {
    return (
      <section className="shadow-soft flex flex-col items-start gap-3 rounded-3xl border border-border/70 bg-card p-6">
        <h2 className="text-lg font-semibold">Gmail access wasn&apos;t granted</h2>
        <p className="text-sm text-muted-foreground">
          On the Google screen, tick the box that lets Ghost Data &ldquo;view your email message
          metadata&rdquo;. That only covers senders and dates, never what your emails say.
        </p>
        <form action={connectGmail}>
          <Button type="submit" className="h-11 rounded-full px-6">
            Try again
          </Button>
        </form>
      </section>
    );
  }

  return <ScanClient email={session.user?.email ?? null} name={session.user?.name ?? null} />;
}
