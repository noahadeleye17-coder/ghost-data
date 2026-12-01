import { cn } from "@/lib/utils";

/** A simple ghost mark: rounded head, wavy hem, two eyes. */
export function GhostMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)}>
      <path
        d="M12 2.5c-4.4 0-7.5 3.3-7.5 7.6v10.4c0 .8.9 1.2 1.5.7l1.6-1.4c.4-.3.9-.3 1.3 0l1.8 1.5c.4.3.9.3 1.3 0l1.8-1.5c.4-.3.9-.3 1.3 0l1.6 1.4c.6.5 1.5.1 1.5-.7V10.1c0-4.3-3.1-7.6-7.5-7.6Z"
        fill="currentColor"
      />
      <ellipse cx="9.4" cy="10.4" rx="1.3" ry="1.7" className="fill-background" />
      <ellipse cx="14.6" cy="10.4" rx="1.3" ry="1.7" className="fill-background" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <GhostMark />
      <span className="text-lg">Ghost Data</span>
    </span>
  );
}
