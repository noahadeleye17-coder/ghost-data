import { formatDate, timeAgo } from "@/lib/format";
import { type OnServiceAction, ServiceActions } from "./service-actions";
import { cn } from "@/lib/utils";
import {
  type AnyService,
  Avatar,
  CategoryPill,
  isEnriched,
  RiskPill,
  StatusPill,
} from "./service-bits";

/** The "you asked, they kept emailing" evidence box. */
export function GhostEvidence({ service }: { service: AnyService }) {
  const request = isEnriched(service) ? service.request : undefined;
  if (request?.status !== "ghost" || request.ghostEvidence.length === 0) return null;
  const n = request.ghostEvidence.length;
  return (
    <div className="rounded-xl bg-red-50 p-3 text-xs text-red-950">
      <p className="font-semibold">
        You asked them to delete your data on {formatDate(request.sentAt)}. They&apos;ve emailed
        you {n} {n === 1 ? "time" : "times"} since.
      </p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {request.ghostEvidence.map((e) => (
          <li key={e.receivedAt} className="flex gap-2">
            <span className="shrink-0 font-medium tabular-nums">{formatDate(e.receivedAt)}</span>
            <span className="text-red-900/80">{e.subject}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ServiceCard({
  service,
  now,
  onAction,
  busy,
}: {
  service: AnyService;
  now: number;
  onAction?: OnServiceAction;
  busy?: boolean;
}) {
  const enriched = isEnriched(service) ? service : null;
  const request = enriched?.request;
  const isGhost = request?.status === "ghost";

  return (
    <article
      className={cn(
        "shadow-soft flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-4",
        isGhost && "border-red-300 ring-4 ring-red-100",
      )}
    >
      <header className="flex items-start gap-3">
        <Avatar name={service.displayName} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{service.displayName}</h3>
          <p className="truncate text-xs text-muted-foreground">{service.domain}</p>
        </div>
        {request && <StatusPill status={request.status} />}
      </header>

      <div className="flex flex-wrap gap-1.5">
        {enriched && (
          <>
            <CategoryPill category={enriched.category} />
            <RiskPill risk={enriched.risk} />
          </>
        )}
        <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-xs">
          {service.emailCount} {service.emailCount === 1 ? "email" : "emails"}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-muted-foreground">First seen</dt>
          <dd className="font-medium">{formatDate(service.firstSeen)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Last seen</dt>
          <dd className="font-medium">{timeAgo(service.lastSeen, now)}</dd>
        </div>
      </dl>

      {enriched && (
        <div className="text-xs">
          <p className="text-muted-foreground">Likely holds (estimate)</p>
          <p>{enriched.estDataHeld.join(", ")}</p>
        </div>
      )}

      {request && !isGhost && (
        <p className="text-xs text-muted-foreground">
          Deletion requested {formatDate(request.sentAt)}
        </p>
      )}

      <GhostEvidence service={service} />

      {onAction && (
        <div className="mt-auto border-t border-border/60 pt-3">
          <ServiceActions service={service} onAction={onAction} busy={busy} />
        </div>
      )}
    </article>
  );
}
