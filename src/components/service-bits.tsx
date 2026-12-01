import { CATEGORY_LABEL } from "@/lib/categories";
import type { Category, RequestStatus, Risk, Service, ServiceSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

export type AnyService = ServiceSummary | Service;

export function isEnriched(s: AnyService): s is Service {
  return "category" in s;
}

/** First letter of the name on a coloured tile. Avoids sending domains to a favicon service. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <div
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl text-base font-semibold text-white",
        className,
      )}
      style={{ backgroundColor: `oklch(0.6 0.11 ${hue})` }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}

const RISK_DOT: Record<Risk, { dot: string; bg: string; label: string }> = {
  high: { dot: "bg-red-500", bg: "bg-red-50 text-red-800", label: "High" },
  medium: { dot: "bg-amber-500", bg: "bg-amber-50 text-amber-800", label: "Medium" },
  low: { dot: "bg-emerald-500", bg: "bg-emerald-50 text-emerald-800", label: "Low" },
};

/** Soft pill with a coloured dot, e.g. "• High". */
export function RiskPill({ risk }: { risk: Risk }) {
  const r = RISK_DOT[risk];
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium",
        r.bg,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", r.dot)} />
      {r.label}
      <span className="sr-only"> risk</span>
    </span>
  );
}

export function CategoryPill({ category }: { category: Category }) {
  return (
    <span className="inline-flex h-6 items-center rounded-full border border-border bg-background px-2.5 text-xs text-foreground/80">
      {CATEGORY_LABEL[category]}
    </span>
  );
}

export function StatusPill({ status }: { status: RequestStatus }) {
  if (status === "ghost") {
    return (
      <span className="inline-flex h-6 items-center gap-1 rounded-full bg-red-600 px-2.5 text-xs font-semibold tracking-wide text-white">
        GHOST
      </span>
    );
  }
  if (status === "confirmed_deleted") {
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-emerald-50 px-2.5 text-xs font-medium text-emerald-800">
        Deleted
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 items-center rounded-full bg-sky-soft px-2.5 text-xs font-medium text-foreground">
      Requested
    </span>
  );
}
