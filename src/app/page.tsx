import Link from "next/link";
import { connectGmail } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";

const PROMISES = [
  "We only read who emailed you and when. Never the subject, never the message.",
  "Nothing is sent without you. You review and send every deletion request yourself.",
  "What a company “likely holds” is an estimate, and we label it that way.",
  "This is not legal advice. It helps you use the rights you already have.",
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-4 py-16">
      <section className="flex flex-col gap-5">
        <p className="text-sm font-medium text-muted-foreground">Ghost Data</p>
        <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
          See who still has your data. Ask them to delete it.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Connect your Gmail and we&apos;ll map every company that holds your data. Send a deletion
          request in one click, then catch the ones that keep emailing you after saying they
          deleted it.
        </p>
        <div className="flex flex-wrap gap-3">
          <form action={connectGmail}>
            <Button type="submit" size="lg">
              Connect Gmail
            </Button>
          </form>
          <Link href="/demo" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Try the demo
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          The demo uses a made-up inbox. No sign-in needed.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">How we protect you</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {PROMISES.map((p) => (
            <li key={p} className="flex gap-2">
              <span aria-hidden className="text-emerald-600">
                &#10003;
              </span>
              {p}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
