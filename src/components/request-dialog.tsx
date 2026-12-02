"use client";

import { Check, Copy, Mail } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { lawFromDomain } from "@/lib/categories";
import { draftLetter, mailtoHref } from "@/lib/letter";
import type { Service } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Shows the drafted deletion request. The user edits it, sends it from their
 * own email, then tells us they sent it. We never send anything ourselves.
 */
export function RequestDialog({
  service,
  onClose,
  onSent,
}: {
  service: Service | null;
  onClose: () => void;
  onSent: (service: Service) => Promise<void>;
}) {
  return (
    <Dialog open={service !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto rounded-3xl p-6 sm:max-w-xl">
        {service && <RequestForm key={service.domain} service={service} onSent={onSent} />}
      </DialogContent>
    </Dialog>
  );
}

function RequestForm({
  service,
  onSent,
}: {
  service: Service;
  onSent: (service: Service) => Promise<void>;
}) {
  const law = service.law ?? lawFromDomain(service.domain);
  const draft = draftLetter({
    companyName: service.displayName,
    domain: service.domain,
    law,
    dataHeld: service.estDataHeld,
  });
  const [to, setTo] = useState(draft.to);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`To: ${to}\nSubject: ${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy. Select the text and copy it by hand.");
    }
  }

  async function confirmSent() {
    setSaving(true);
    setError(null);
    try {
      await onSent(service);
    } catch (err) {
      setError(
        err instanceof Error && err.message === "db_not_configured"
          ? "Request tracking isn't set up on this server yet."
          : "Couldn't save that. Please try again.",
      );
      setSaving(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-xl font-semibold">
          Ask {service.displayName} to delete your data
        </DialogTitle>
        <DialogDescription>
          {law === "ndpa"
            ? "This cites your right to erasure under Nigeria's Data Protection Act 2023."
            : "This cites Nigeria's Data Protection Act and, where it applies, the EU's GDPR."}{" "}
          Edit anything you like, then send it from your own email.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-xs font-medium">
          To
          <Input value={to} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-xl" />
          <span className="font-normal text-muted-foreground">
            Our guess. Check their privacy policy for the right address.
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium">
          Subject
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="h-10 rounded-xl"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium">
          Message
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={12}
            className="rounded-xl text-sm leading-relaxed"
          />
        </label>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium">1. Send it from your email</p>
        <div className="flex flex-wrap gap-2">
          <a
            href={mailtoHref({ to, subject, body })}
            className={cn(buttonVariants({ variant: "outline" }), "h-10 rounded-full px-4")}
          >
            <Mail className="size-4" aria-hidden />
            Open in email
          </a>
          <Button variant="outline" onClick={copy} className="h-10 rounded-full px-4">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? "Copied" : "Copy text"}
          </Button>
        </div>
        <p className="text-xs font-medium">2. Tell us once it&apos;s sent, so we can watch for ghosts</p>
        <Button onClick={confirmSent} disabled={saving} className="h-11 rounded-full px-6">
          {saving ? "Saving…" : "I've sent it"}
        </Button>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <p className="border-t border-border/60 pt-4 text-xs text-muted-foreground">
        Ghost Data is not legal advice. This letter helps you use rights you already have. We never
        send emails for you.
      </p>
    </>
  );
}
