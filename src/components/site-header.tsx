import Link from "next/link";
import { connectGmail } from "@/app/actions";
import { HeaderCta } from "@/components/header-cta";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#privacy", label: "Privacy" },
  { href: "/demo", label: "Demo" },
];

/** Floating frosted pill navbar, fixed to the top of every page. */
export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-3 z-50 px-4">
      <nav
        aria-label="Main"
        className="glass shadow-soft mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-full border border-white/60 pr-2 pl-5"
      >
        <Link href="/" aria-label="Ghost Data home">
          <Logo />
        </Link>
        <ul className="hidden items-center gap-1 text-sm md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="rounded-full px-3 py-2 text-foreground/80 transition-colors hover:bg-black/5 hover:text-foreground"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <HeaderCta>
          <form action={connectGmail}>
            <Button type="submit" className="h-10 rounded-full px-5">
              Connect Gmail
            </Button>
          </form>
        </HeaderCta>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/70">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <Logo className="text-foreground" />
          <p className="max-w-sm">
            Find who holds your data, ask them to delete it, and catch the ones that don&apos;t.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <div className="flex gap-4">
            <Link href="/demo" className="hover:text-foreground">
              Demo
            </Link>
            <Link href="/#privacy" className="hover:text-foreground">
              Privacy
            </Link>
          </div>
          <p className="max-w-sm text-xs sm:text-right">
            Ghost Data is not legal advice. It helps you use the rights you already have under
            Nigeria&apos;s Data Protection Act and laws like it.
          </p>
        </div>
      </div>
    </footer>
  );
}
