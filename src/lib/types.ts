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

/** A service with the AI-derived fields filled in (demo data has these pre-set). */
export interface Service extends ServiceSummary {
  category: Category;
  risk: Risk;
  /** Estimate only, inferred from category. Never shown as fact. */
  estDataHeld: string[];
  request?: DeletionRequest;
}
