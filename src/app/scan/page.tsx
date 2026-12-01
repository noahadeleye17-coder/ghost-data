import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { connectGmail } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { ScanClient } from "./scan-client";

export const metadata: Metadata = { title: "Scan your inbox · Ghost Data" };

export default function ScanPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <h1 className="font-heading text-2xl font-semibold">Your data map</h1>
      {/* The session read must stream in behind a boundary (Cache Components). */}
      <Suspense fallback={<p className="text-sm text-muted-foreground">Checking your sign-in…</p>}>
        <ScanGate />
      </Suspense>
    </main>
  );
}

async function ScanGate() {
  // Auth.js touches crypto before it reads cookies, so mark this as request-time first.
  await connection();
  const session = await auth();
  if (!session) redirect("/");

  if (!session.hasGmail) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm">
          You signed in, but Gmail access wasn&apos;t granted. On the Google screen, tick the box
          that lets Ghost Data &ldquo;view your email message metadata&rdquo;.
        </p>
        <form action={connectGmail}>
          <Button type="submit">Try again</Button>
        </form>
      </div>
    );
  }

  return <ScanClient email={session.user?.email ?? null} />;
}
