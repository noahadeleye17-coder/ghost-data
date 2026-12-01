import type { Category } from "./types";

/*
 * Deletion request letters. Shared by the server (AI drafting) and the
 * browser (fallback template, filling in the user's details, mailto links).
 *
 * The user's name and email are never sent to the AI. Drafts use the
 * placeholders below and the browser fills them in.
 */

export const NAME_PLACEHOLDER = "{{NAME}}";
export const EMAIL_PLACEHOLDER = "{{EMAIL}}";

export interface Draft {
  subject: string;
  body: string;
}

export interface DraftInput {
  domain: string;
  name: string;
  category: Category;
  estDataHeld: string[];
}

export type Law = "ndpa" | "gdpr";

/**
 * Nigerian companies get an NDPA request; everyone else gets GDPR wording
 * with the NDPA alongside. Demo companies are all Nigerian in the story.
 */
export function lawFor(domain: string): Law {
  return domain.endsWith(".ng") || domain.endsWith(".demo") ? "ndpa" : "gdpr";
}

export const LAW_TEXT: Record<Law, string> = {
  ndpa: "the Nigeria Data Protection Act 2023 (NDPA), which gives me the right to have my personal data erased",
  gdpr: "Article 17 of the General Data Protection Regulation (GDPR) and the Nigeria Data Protection Act 2023 (NDPA), which give me the right to have my personal data erased",
};

/** Plain, polite request. Used for the demo and whenever the AI is unavailable. */
export function templateDraft(input: DraftInput): Draft {
  const extras = input.estDataHeld.filter((d) => d !== "Name" && d !== "Email");
  // "Phone number" -> "phone number", but "BVN" stays "BVN".
  const items = ["my name", ...extras.map((d) => (d === d.toUpperCase() ? d : d.toLowerCase()))];
  const examples =
    items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0];
  return {
    subject: "Request to delete my personal data",
    body: `Hello ${input.name} team,

I am asking you to delete all personal data you hold about me, under ${LAW_TEXT[lawFor(input.domain)]}.

This covers my account and anything linked to the email address ${EMAIL_PLACEHOLDER}, including ${examples}.

Please:
1. Delete my personal data from your systems, and ask anyone you shared it with to do the same.
2. Close any account I have with you.
3. Stop sending me marketing messages.
4. Confirm in writing when this is done, within 30 days.

If the law requires you to keep some records, please tell me what you are keeping and why.

Thank you,
${NAME_PLACEHOLDER}`,
  };
}

/** Swap the placeholders for the user's details. Leaves them visible if unknown. */
export function fillDraft(draft: Draft, user: { name?: string | null; email?: string | null }): Draft {
  const fill = (s: string) =>
    s
      .replaceAll(NAME_PLACEHOLDER, user.name?.trim() || "[Your name]")
      .replaceAll(EMAIL_PLACEHOLDER, user.email?.trim() || "[your email address]");
  return { subject: fill(draft.subject), body: fill(draft.body) };
}

/** A best guess. Most companies list the real address in their privacy policy. */
export function guessPrivacyAddress(domain: string): string {
  return `privacy@${domain}`;
}

export function mailtoLink(to: string, draft: Draft): string {
  const params = `subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  return `mailto:${encodeURIComponent(to).replace("%40", "@")}?${params}`;
}
