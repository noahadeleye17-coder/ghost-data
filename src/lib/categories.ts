import type { Category, Classification, Law, Risk, Service, ServiceSummary } from "./types";

export const CATEGORIES: Category[] = [
  "fintech",
  "betting",
  "shopping",
  "social",
  "education",
  "newsletter",
  "work",
  "software",
  "other",
];

export const CATEGORY_LABEL: Record<Category, string> = {
  fintech: "Fintech & loans",
  betting: "Betting",
  shopping: "Shopping",
  social: "Social",
  education: "Education",
  newsletter: "Newsletters",
  work: "Work & jobs",
  software: "Software & tools",
  other: "Other",
};

/**
 * What a company in each category usually holds, and how risky that is.
 * Deliberately rule-based, not AI-generated: it's consistent, free, and the AI
 * can't make it up. The UI always labels it as an estimate.
 */
export const CATEGORY_PROFILE: Record<Category, { risk: Risk; estDataHeld: string[] }> = {
  fintech: {
    risk: "high",
    estDataHeld: ["Name", "Email", "Phone number", "BVN", "Bank details", "Phone contacts"],
  },
  betting: {
    risk: "high",
    estDataHeld: ["Name", "Email", "Phone number", "Date of birth", "Payment info"],
  },
  shopping: {
    risk: "medium",
    estDataHeld: ["Name", "Email", "Phone number", "Home address", "Payment info"],
  },
  social: { risk: "medium", estDataHeld: ["Name", "Email", "Phone number", "Photos", "Contacts"] },
  education: { risk: "medium", estDataHeld: ["Name", "Email", "Phone number", "School records"] },
  newsletter: { risk: "low", estDataHeld: ["Email"] },
  work: { risk: "medium", estDataHeld: ["Name", "Email", "Phone number", "CV and work history"] },
  software: { risk: "medium", estDataHeld: ["Name", "Email", "Usage data", "Files you uploaded"] },
  other: { risk: "medium", estDataHeld: ["Name", "Email", "Phone number"] },
};

/** Without AI: a .ng domain is Nigerian, anything else gets GDPR-style wording. */
export function lawFromDomain(domain: string): Law {
  return domain.endsWith(".ng") ? "ndpa" : "gdpr";
}

/** Combine a scanned domain with Gemini's answer into a full service card. */
export function enrich(summary: ServiceSummary, c: Classification): Service {
  return {
    ...summary,
    displayName: c.name,
    category: c.category,
    law: c.law ?? lawFromDomain(summary.domain),
    ...CATEGORY_PROFILE[c.category],
  };
}
