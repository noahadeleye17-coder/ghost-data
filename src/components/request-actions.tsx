"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { type Draft, type DraftInput, templateDraft } from "@/lib/draft";
import type { RequestStore } from "@/lib/request-store";
import type { Service } from "@/lib/types";
import { type DraftState, RequestDialog } from "./request-dialog";
import type { AnyService } from "./service-bits";
import { isEnriched } from "./service-bits";

/*
 * Lets any card or table row start a deletion request without threading
 * callbacks through the data map. Screens without a provider (the landing
 * page preview) simply show no buttons.
 */

export interface DraftUser {
  name?: string | null;
  email?: string | null;
}

interface Actions {
  store: RequestStore;
  openDraft: (service: Service) => void;
}

const ActionsContext = createContext<Actions | null>(null);

async function fetchDraft(input: DraftInput): Promise<DraftState> {
  try {
    const res = await fetch("/api/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: input.domain, name: input.name, category: input.category }),
    });
    if (!res.ok) throw new Error(`Draft failed (${res.status})`);
    const data = (await res.json()) as Draft & { source: "ai" | "template" };
    return { status: "ready", draft: { subject: data.subject, body: data.body }, source: data.source };
  } catch {
    return { status: "ready", draft: templateDraft(input), source: "template" };
  }
}

export function RequestActionsProvider({
  store,
  user,
  children,
}: {
  store: RequestStore;
  user: DraftUser;
  children: React.ReactNode;
}) {
  const [active, setActive] = useState<{ service: Service; draft: DraftState } | null>(null);

  const openDraft = useCallback((service: Service) => {
    setActive({ service, draft: { status: "loading" } });
    const input: DraftInput = {
      domain: service.domain,
      name: service.displayName,
      category: service.category,
      estDataHeld: service.estDataHeld,
    };
    void fetchDraft(input).then((draft) =>
      // Ignore a late answer if they've closed the dialog or moved on to another company.
      setActive((prev) => (prev?.service.domain === service.domain ? { ...prev, draft } : prev)),
    );
  }, []);

  const value = useMemo(() => ({ store, openDraft }), [store, openDraft]);

  return (
    <ActionsContext.Provider value={value}>
      {children}
      <RequestDialog
        service={active?.service ?? null}
        draft={active?.draft ?? { status: "loading" }}
        user={user}
        onClose={() => setActive(null)}
        onSent={(service) => {
          store.markRequested(service);
          setActive(null);
        }}
      />
    </ActionsContext.Provider>
  );
}

/** The buttons under a company: what you can do next depends on where its request is. */
export function RequestControls({ service }: { service: AnyService }) {
  const actions = useContext(ActionsContext);
  if (!actions || !isEnriched(service)) return null;
  const { store, openDraft } = actions;
  const status = service.request?.status;
  const btn = "h-9 rounded-full px-4";

  if (!status) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button className={btn} onClick={() => openDraft(service)}>
          Delete my data
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "ghost" && (
        <Button className={btn} onClick={() => openDraft(service)}>
          Ask again
        </Button>
      )}
      {status !== "confirmed_deleted" && (
        <Button
          variant="outline"
          className={btn}
          onClick={() => store.markDeleted(service.domain)}
          title="Use this when they reply to say your data has been deleted"
        >
          They confirmed deletion
        </Button>
      )}
      <Button
        variant="ghost"
        className={btn}
        onClick={() => {
          if (confirm(`Clear the request to ${service.displayName}? Any ghost evidence goes too.`)) {
            store.undo(service.domain);
          }
        }}
      >
        Clear request
      </Button>
    </div>
  );
}
