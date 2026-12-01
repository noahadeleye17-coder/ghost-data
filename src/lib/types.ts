export type Category =
  | "fintech"
  | "betting"
  | "shopping"
  | "social"
  | "education"
  | "newsletter"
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
}

/** One email, reduced to the minimum we need. No body, ever. */
export interface ScannedMessage {
  domain: string;
  senderName: string;
  /** Epoch milliseconds, from Gmail's internalDate. */
  receivedAt: number;
  /**
   * Only set for possible ghost evidence: mail from a company the user asked
   * to delete their data, received after the request. Otherwise never returned.
   */
  evidence?: { sender: string; subject: string };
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

/** Enough to keep showing a company after it stops appearing in scans. */
export type CompanySnapshot = Pick<
  Service,
  "displayName" | "category" | "emailCount" | "firstSeen" | "lastSeen"
>;

export interface DeletionRequest {
  sentAt: number;
  status: RequestStatus;
  /** When the user said the company confirmed deletion. */
  confirmedAt?: number;
  ghostEvidence: GhostEvidence[];
  /** Saved when the request is made. Demo seeds don't need one. */
  company?: CompanySnapshot;
}

/** A service with the AI-derived fields filled in (demo data has these pre-set). */
export interface Service extends ServiceSummary {
  category: Category;
  risk: Risk;
  /** Estimate only, inferred from category. Never shown as fact. */
  estDataHeld: string[];
  request?: DeletionRequest;
}
