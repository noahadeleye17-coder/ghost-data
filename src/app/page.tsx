import {
  Database,
  EyeOff,
  Hand,
  Info,
  Mail,
  Map as MapIcon,
  Scale,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { connectGmail } from "@/app/actions";
import { GhostMark } from "@/components/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FindPreview, GhostPreview, HeroPreview } from "./landing-previews";

const pillPrimary = "h-12 rounded-full px-7 text-base";
const pillSecondary = cn(
  buttonVariants({ variant: "outline" }),
  "h-12 rounded-full border-white/80 bg-white/70 px-7 text-base backdrop-blur hover:bg-white",
);

function CtaButtons({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:justify-center", className)}>
      <form action={connectGmail}>
        <Button type="submit" className={cn(pillPrimary, "w-full sm:w-auto")}>
          Connect Gmail
        </Button>
      </form>
      <Link href="/demo" className={pillSecondary}>
        Try the demo
      </Link>
    </div>
  );
}

const STEPS = [
  {
    icon: Mail,
    title: "Connect Gmail",
    body: "Sign in with Google. We can see who emailed you and when. Never the subject, never the message.",
  },
  {
    icon: MapIcon,
    title: "See your data map",
    body: "AI sorts years of senders into the companies behind them, how risky each one is, and what they likely hold.",
  },
  {
    icon: Send,
    title: "Request deletion",
    body: "One click drafts a polite request under Nigeria's Data Protection Act. You review it and send it yourself.",
  },
];

const PROMISES = [
  {
    icon: EyeOff,
    title: "Metadata only",
    body: "Google only lets us see the sender and date of your emails. We can't read what they say.",
  },
  {
    icon: Hand,
    title: "Nothing sent without you",
    body: "Every deletion request is shown to you first. You edit it and you press send.",
  },
  {
    icon: Info,
    title: "Estimates, clearly labelled",
    body: "What a company “likely holds” is based on its category, and we always say so.",
  },
  {
    icon: Database,
    title: "We keep the minimum",
    body: "No email addresses. We only store companies you've asked to delete your data, under an anonymous id.",
  },
  {
    icon: Sparkles,
    title: "AI sees almost nothing",
    body: "Google's Gemini only sees company domains and sender names, never your emails or address. Its free tier may use them to improve Google's products.",
  },
  {
    icon: Trash2,
    title: "Delete it all, any time",
    body: "One button removes everything Ghost Data stored about you. We practise what we preach.",
  },
  {
    icon: Scale,
    title: "Not legal advice",
    body: "Ghost Data helps you use the rights you already have. It doesn't replace a lawyer.",
  },
];

function Feature({
  eyebrow,
  title,
  body,
  points,
  visual,
  flip = false,
}: {
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  visual: React.ReactNode;
  flip?: boolean;
}) {
  return (
    <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
      <div className={cn("rounded-[28px] bg-mist p-4 sm:p-8", flip && "md:order-2")}>{visual}</div>
      <div className="flex flex-col gap-4">
        <p className="eyebrow">{eyebrow}</p>
        <h3 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h3>
        <p className="text-lg text-muted-foreground">{body}</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {points.map((p) => (
            <li
              key={p}
              className="rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-foreground/80"
            >
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function RequestPreview() {
  return (
    <div className="shadow-soft flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 text-sm">
      <div className="flex flex-col gap-1 border-b border-border/60 pb-3 text-xs text-muted-foreground">
        <p>
          <span className="font-medium text-foreground">To:</span> privacy@quicknaira.demo
        </p>
        <p>
          <span className="font-medium text-foreground">Subject:</span> Request to erase my
          personal data
        </p>
      </div>
      <p className="leading-relaxed text-foreground/85">
        Hello QuickNaira Loans team,
        <br />
        <br />
        Under the Nigeria Data Protection Act 2023, I ask you to erase all personal
        data you hold about me, and to confirm in writing once this is done.
      </p>
      <div className="flex flex-wrap gap-2" aria-hidden>
        <span className="rounded-full bg-foreground px-4 py-2 text-xs font-medium text-background">
          Open in email
        </span>
        <span className="rounded-full border border-border px-4 py-2 text-xs font-medium">
          Copy text
        </span>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Hero */}
      <section className="bg-mist px-4 pt-32 pb-16 sm:pt-40">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
          <span className="glass inline-flex items-center gap-2 rounded-full border border-white/70 px-4 py-1.5 text-xs font-medium">
            <GhostMark className="size-4" />
            Built around Nigeria&apos;s Data Protection Act
          </span>
          <h1 className="text-5xl font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">
            See who still has your data
          </h1>
          <p className="max-w-xl text-lg text-foreground/70 text-pretty sm:text-xl">
            Map every company that holds your details, ask them to delete it in one click, and
            catch the ones that keep emailing after saying they did.
          </p>
          <CtaButtons className="w-full sm:w-auto" />
          <p className="text-xs text-foreground/60">
            Read-only access to senders and dates. No sign-in needed for the demo.
          </p>
        </div>
        <div className="mt-14">
          <HeroPreview />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-24 px-4 py-24">
        <div className="mx-auto flex max-w-5xl flex-col gap-12">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Three steps to take your data back
            </h2>
          </div>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className="shadow-soft flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-soft">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground tabular-nums">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="text-xl font-semibold">{s.title}</h3>
                <p className="text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 pb-24">
        <div className="mx-auto flex max-w-5xl flex-col gap-24">
          <Feature
            eyebrow="Your data map"
            title="Every company that has your details, in one place"
            body="Loan apps you tried once, betting sites, shops, school portals. We go back years through your inbox and sort them so the risky ones rise to the top."
            points={["Sorted by AI", "Risk levels", "Goes back years", "Search and filter"]}
            visual={<FindPreview />}
          />
          <Feature
            flip
            eyebrow="Deletion requests"
            title="Ask them to delete it, without the legal homework"
            body="Pick a company and get a short, polite erasure request citing the right law. Edit it if you like, then send it from your own email."
            points={["NDPA and GDPR wording", "You review every word", "Tracks the date you asked"]}
            visual={<RequestPreview />}
          />
          <Feature
            eyebrow="Ghost detection"
            title="Catch the companies that don't let go"
            body="If a company emails you after you asked them to delete your data, it turns into a ghost, with the dates and subjects as evidence."
            points={["Automatic on re-scan", "Evidence you can keep", "No guesswork"]}
            visual={<GhostPreview />}
          />
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="scroll-mt-24 bg-card px-4 py-24">
        <div className="mx-auto flex max-w-5xl flex-col gap-12">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="eyebrow">How we protect you</p>
            <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              A privacy tool that respects your privacy
            </h2>
          </div>
          <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {PROMISES.map((p) => (
              <li key={p.title} className="flex flex-col gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-muted">
                  <p.icon className="size-5" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold">{p.title}</h3>
                <p className="text-muted-foreground">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final call to action */}
      <section className="px-4 py-24">
        <div className="bg-mist mx-auto flex max-w-5xl flex-col items-center gap-6 rounded-[32px] px-6 py-16 text-center">
          <GhostMark className="size-10" />
          <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Find your ghosts
          </h2>
          <p className="max-w-lg text-lg text-foreground/70">
            It takes a few minutes. You&apos;ll probably be surprised who&apos;s still holding on.
          </p>
          <CtaButtons className="w-full sm:w-auto" />
        </div>
      </section>
    </main>
  );
}
