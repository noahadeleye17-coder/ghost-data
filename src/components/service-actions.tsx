"use client";

import { Button } from "@/components/ui/button";
import { type AnyService, isEnriched } from "./service-bits";

export type ServiceAction = "draft" | "confirm_deleted" | "reopen" | "undo";
export type OnServiceAction = (action: ServiceAction, service: AnyService) => void;

/** The buttons that move a company through: not requested -> requested -> deleted or ghost. */
export function ServiceActions({
  service,
  onAction,
  busy = false,
}: {
  service: AnyService;
  onAction: OnServiceAction;
  busy?: boolean;
}) {
  if (!isEnriched(service)) {
    return <span className="text-xs text-muted-foreground">Sorting…</span>;
  }
  const status = service.request?.status;
  const act = (a: ServiceAction) => (e: React.MouseEvent) => {
    e.stopPropagation();
    onAction(a, service);
  };
  const pill = "h-8 rounded-full px-3.5 text-xs";

  if (!status) {
    return (
      <Button className={pill} onClick={act("draft")} disabled={busy}>
        Request deletion
      </Button>
    );
  }
  if (status === "confirmed_deleted") {
    return (
      <Button variant="ghost" className={pill} onClick={act("reopen")} disabled={busy}>
        Reopen
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {status === "ghost" && (
        <Button className={pill} onClick={act("draft")} disabled={busy}>
          Send again
        </Button>
      )}
      <Button variant="outline" className={pill} onClick={act("confirm_deleted")} disabled={busy}>
        They deleted it
      </Button>
      <Button variant="ghost" className={pill} onClick={act("undo")} disabled={busy}>
        Undo request
      </Button>
    </div>
  );
}
