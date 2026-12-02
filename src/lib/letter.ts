import type { Law } from "./types";

/*
 * The deletion request letter. Deliberately a fixed template, not AI-written:
 * the legal wording should be reliable and the same every time. AI only helps
 * choose which law to cite (via classification).
 *
 * This is not legal advice, and the UI says so next to the letter.
 */

export interface Letter {
  to: string;
  subject: string;
  body: string;
}

export function draftLetter(input: {
  companyName: string;
  domain: string;
  law: Law;
  dataHeld: string[];
}): Letter {
  const basis =
    input.law === "ndpa"
      ? "my right to erasure under the Nigeria Data Protection Act 2023"
      : "my right to erasure under data protection law, including the Nigeria Data Protection Act 2023 and, where it applies to you, Article 17 of the EU General Data Protection Regulation (GDPR)";

  // Lowercase for mid-sentence, but keep acronyms like BVN as they are.
  const examples = input.dataHeld
    .filter((d) => d !== "Email")
    .map((d) => (d === d.toUpperCase() ? d : d.toLowerCase()));
  const dataLine =
    examples.length > 0
      ? `This includes my email address and any other details linked to it, such as my ${joinList(examples)}.`
      : "This includes my email address and any other details linked to it.";

  const body = [
    `Hello ${input.companyName} team,`,
    "",
    `I am writing to ask you to erase all personal data you hold about me, using ${basis}.`,
    "",
    dataLine,
    "",
    "Please also:",
    "- stop sending me marketing emails,",
    "- ask anyone you have shared my data with to delete it too, and",
    "- confirm in writing once this is done.",
    "",
    "If the law requires you to keep any of my data, please tell me what you are keeping and why.",
    "",
    "Thank you,",
    "[Your name]",
  ].join("\n");

  return {
    to: `privacy@${input.domain}`,
    subject: "Request to erase my personal data",
    body,
  };
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** A mailto: link. Encoded with %20 for spaces, which every mail app understands. */
export function mailtoHref(letter: Letter): string {
  const q = `subject=${encodeURIComponent(letter.subject)}&body=${encodeURIComponent(letter.body)}`;
  return `mailto:${encodeURIComponent(letter.to).replace(/%40/g, "@")}?${q}`;
}
