import Link from "next/link";
import { GhostMark } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="bg-mist flex flex-1 flex-col items-center justify-center gap-5 px-4 pt-32 pb-24 text-center">
      <GhostMark className="size-12" />
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">This page has vanished</h1>
      <p className="max-w-md text-lg text-foreground/70">
        Unlike some companies, we actually delete things. Let&apos;s get you back.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/" className={cn(buttonVariants(), "h-12 rounded-full px-7 text-base")}>
          Go home
        </Link>
        <Link
          href="/demo"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-12 rounded-full border-white/80 bg-white/70 px-7 text-base",
          )}
        >
          Try the demo
        </Link>
      </div>
    </main>
  );
}
