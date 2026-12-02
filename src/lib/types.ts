export type Category =
  | "fintech"
  | "betting"
  | "shopping"
  | "social"
  | "education"
  | "newsletter"
  | "work"
  | "software"
  | "other";

export type Risk = "high" | "medium" | "low";

export type RequestStatus = "requested" | "confirmed_deleted" | "ghost";

/** What Gemini tells us about one sender domain. */
export interface Classification {
  domain: string;
  /** Clean brand name, e.g. "Micro1" instead of "support". */
  name: string;
  category: Category;
  confidence: "high" | "low";
  /** Nigerian company (NDPA) or foreign (GDPR-style wording). */
  law?: Law;
}

/** One email, reduced to the minimum we need. No subject, no body. */
export interface ScannedMessage {
  domain: string;
  senderName: string;
  /** Epoch milliseconds, from Gmail's internalDate. */
  receivedAt: number;
}

/** A company/service, built by grouping messages by sender domain. */
export interface ServiceSummary {
  domain: string;
  displayName: string;
  /** Up to 3 most common sender names for this domain, most common first. */
  senderNames: string[];
  emailCount: number;
  firstSeen: number;
  lastSeen: number;
}

export interface GhostEvidence {
  sender: string;
  subject: string;
  receivedAt: number;
}

export interface DeletionRequest {
  sentAt: number;
  status: RequestStatus;
  ghostEvidence: GhostEvidence[];
}

/** A deletion request as stored (Supabase for real users, browser for the demo). */
export interface TrackedRequest extends DeletionRequest {
  domain: string;
  displayName: string;
  category: Category;
}

/** Which law the request letter cites. */
export type Law = "ndpa" | "gdpr";

/** A service with the AI-derived fields filled in (demo data has these pre-set). */
export interface Service extends ServiceSummary {
  category: Category;
  risk: Risk;
  /** Estimate only, inferred from category. Never shown as fact. */
  estDataHeld: string[];
  law?: Law;
  request?: DeletionRequest;
}
