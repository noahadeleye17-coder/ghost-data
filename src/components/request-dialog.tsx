"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Check, Copy, Mail, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { type Draft, fillDraft, guessPrivacyAddress, mailtoLink } from "@/lib/draft";
import type { Service } from "@/lib/types";
import type { DraftUser } from "./request-actions";

export type DraftState =
  | { status: "loading" }
  | { status: "ready"; draft: Draft; source: "ai" | "template" };

/**
 * Review-and-send screen for one deletion request. Nothing is sent from here:
 * the user opens it in their own email app or copies it, then tells us they sent it.
 */
export function RequestDialog({
  service,
  draft,
  user,
  onClose,
  onSent,
}: {
  service: Service | null;
  draft: DraftState;
  user: DraftUser;
  onClose: () => void;
  onSent: (service: Service) => void;
}) {
  return (
    <Dialog.Root open={service !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-4">
          <Dialog.Popup className="shadow-soft flex max-h-[100dvh] w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-t-3xl border border-border/70 bg-card p-5 transition-all data-ending-style:translate-y-4 data-ending-style:opacity-0 data-starting-style:translate-y-4 data-starting-style:opacity-0 sm:max-h-[90dvh] sm:rounded-3xl sm:p-6">
            {service && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <Dialog.Title className="text-xl font-semibold">
                      Ask {service.displayName} to delete your data
                    </Dialog.Title>
                    <Dialog.Description className="text-sm text-muted-foreground">
                      Read it, change anything you like, then send it from your own email.
                    </Dialog.Description>
                  </div>
                  <Dialog.Close
                    aria-label="Close"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <X className="size-4" />
                  </Dialog.Close>
                </div>

                {draft.status === "loading" ? (
                  <div aria-live="polite" className="flex flex-col gap-3">
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Sparkles className="size-4 animate-pulse" aria-hidden />
                      Writing your request…
                    </p>
                    <div className="h-10 animate-pulse rounded-xl bg-muted" />
                    <div className="h-64 animate-pulse rounded-xl bg-muted" />
                  </div>
                ) : (
                  <DraftEditor
                    // Fresh fields for each company.
                    key={service.domain}
                    service={service}
                    initial={fillDraft(draft.draft, user)}
                    source={draft.source}
                    onSent={() =>
                      service.request ? onClose() : onSent(service)
                    }
                  />
                )}

                <p className="border-t border-border/70 pt-3 text-xs text-muted-foreground">
                  Ghost Data is not legal advice. This is a standard request you&apos;re entitled
                  to make. If a company refuses or ignores you, you can complain to the Nigeria
                  Data Protection Commission.
                </p>
              </>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const field =
  "w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function DraftEditor({
  service,
  initial,
  source,
  onSent,
}: {
  service: Service;
  initial: Draft;
  source: "ai" | "template";
  onSent: () => void;
}) {
  const [to, setTo] = useState(() => guessPrivacyAddress(service.domain));
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [copied, setCopied] = useState(false);
  const draft = { subject, body };

  async function copy() {
    try {
      await navigator.clipboard.writeText(`To: ${to}\nSubject: ${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked. They can still select the text by hand.
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-sky-soft px-3 py-1 text-xs">
        <Sparkles className="size-3.5" aria-hidden />
        {source === "ai"
          ? "Drafted by AI for this company. Check it before you send."
          : "Standard request letter. Check it before you send."}
      </p>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">To</span>
        <input
          type="email"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className={`${field} h-10`}
        />
        <span className="text-xs text-muted-foreground">
          Our best guess. Look for a privacy or data protection email in {service.displayName}
          &apos;s privacy policy and use that if there is one.
        </span>
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Subject</span>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} className={`${field} h-10`} />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Message</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={14}
          className={`${field} resize-y py-3 leading-relaxed`}
        />
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <a
            href={mailtoLink(to, draft)}
            className={buttonVariants({ variant: "outline", className: "h-10 rounded-full px-4" })}
          >
            <Mail aria-hidden />
            Open in email app
          </a>
          <Button variant="outline" className="h-10 rounded-full px-4" onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <Button className="h-10 rounded-full px-5" onClick={onSent}>
          {service.request ? "Done" : "I've sent it"}
        </Button>
      </div>
      {!service.request && (
        <p className="text-xs text-muted-foreground">
          When you tap &ldquo;I&apos;ve sent it&rdquo; we note today&apos;s date. If{" "}
          {service.displayName} emails you after that, your next re-scan will flag them as a
          ghost.
        </p>
      )}
    </div>
  );
}
