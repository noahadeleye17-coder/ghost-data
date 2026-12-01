import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, timeAgo } from "@/lib/format";
import type { Risk, Service, ServiceSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

const RISK_STYLE: Record<Risk, string> = {
  high: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  low: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
};

function isEnriched(s: ServiceSummary | Service): s is Service {
  return "category" in s;
}

/** First letter of the name on a coloured tile. Avoids sending domains to a favicon service. */
function Avatar({ name }: { name: string }) {
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <div
      aria-hidden
      className="flex size-10 shrink-0 items-center justify-center rounded-lg text-base font-semibold text-white"
      style={{ backgroundColor: `hsl(${hue} 55% 42%)` }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}

export function ServiceCard({ service, now }: { service: ServiceSummary | Service; now: number }) {
  const enriched = isEnriched(service) ? service : null;
  const request = enriched?.request;
  const isGhost = request?.status === "ghost";

  return (
    <Card className={cn(isGhost && "ring-2 ring-red-500/70")}>
      <CardHeader className="flex items-start gap-3">
        <Avatar name={service.displayName} />
        <div className="min-w-0 flex-1">
          <CardTitle className="truncate">{service.displayName}</CardTitle>
          <p className="truncate text-xs text-muted-foreground">{service.domain}</p>
        </div>
        {request && <RequestBadge status={request.status} />}
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {enriched && (
            <>
              <Badge variant="outline" className="capitalize">
                {enriched.category}
              </Badge>
              <Badge className={cn("capitalize", RISK_STYLE[enriched.risk])}>
                {enriched.risk} risk
              </Badge>
            </>
          )}
          <Badge variant="secondary">
            {service.emailCount} {service.emailCount === 1 ? "email" : "emails"}
          </Badge>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <dt className="text-muted-foreground">First seen</dt>
            <dd>{formatDate(service.firstSeen)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Last seen</dt>
            <dd>{timeAgo(service.lastSeen, now)}</dd>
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

        {isGhost && request && request.ghostEvidence.length > 0 && (
          <div className="rounded-lg bg-red-50 p-3 text-xs text-red-900 dark:bg-red-950/60 dark:text-red-100">
            <p className="font-medium">
              You asked them to delete your data on {formatDate(request.sentAt)}. They have
              emailed you {request.ghostEvidence.length}{" "}
              {request.ghostEvidence.length === 1 ? "time" : "times"} since.
            </p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {request.ghostEvidence.map((e) => (
                <li key={e.receivedAt}>
                  <span className="font-medium">{formatDate(e.receivedAt)}:</span> {e.subject}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RequestBadge({ status }: { status: NonNullable<Service["request"]>["status"] }) {
  if (status === "ghost") {
    return <Badge className="bg-red-600 text-white">GHOST</Badge>;
  }
  if (status === "confirmed_deleted") {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
        Deleted
      </Badge>
    );
  }
  return <Badge variant="secondary">Requested</Badge>;
}
