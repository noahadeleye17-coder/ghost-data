import { getDomain, getDomainWithoutSuffix } from "tldts";
import type { ScannedMessage, ServiceSummary } from "./types";

/**
 * Parse a raw From header like `"ShopMart" <deals@mail.shopmart.com.ng>`
 * into a display name and email address.
 */
export function parseFromHeader(raw: string): { name: string; email: string } {
  const angle = raw.match(/^\s*"?(.*?)"?\s*<([^>]+)>\s*$/);
  const email = (angle ? angle[2] : raw.replace(/^\s*<|>\s*$/g, "")).trim().toLowerCase();
  const name = angle?.[1].trim() || brandFromEmail(email);
  return { name, email };
}

/** `noreply@accounts.shopmart.com.ng` -> "Shopmart". Used when there's no display name. */
function brandFromEmail(email: string): string {
  const host = email.split("@")[1] ?? "";
  const brand = getDomainWithoutSuffix(host) || host || email;
  return brand.charAt(0).toUpperCase() + brand.slice(1);
}

/**
 * Reduce an email address to the company's registrable domain, so
 * `news@mail.shopmart.com.ng` and `help@shopmart.com.ng` both become
 * `shopmart.com.ng`. Returns null if the address has no usable domain.
 */
export function senderDomain(email: string): string | null {
  const host = email.split("@")[1];
  if (!host) return null;
  return getDomain(host) ?? host;
}

/** Personal mailbox providers. Mail from these is from people, not companies. */
const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
]);

export function isPersonalDomain(domain: string): boolean {
  return PERSONAL_DOMAINS.has(domain);
}

/** Group messages into one summary per sender domain, busiest first. */
export function groupByDomain(messages: ScannedMessage[]): ServiceSummary[] {
  const byDomain = new Map<
    string,
    Omit<ServiceSummary, "senderNames"> & { names: Map<string, number> }
  >();

  for (const m of messages) {
    const existing = byDomain.get(m.domain);
    if (!existing) {
      byDomain.set(m.domain, {
        domain: m.domain,
        displayName: m.senderName,
        emailCount: 1,
        firstSeen: m.receivedAt,
        lastSeen: m.receivedAt,
        names: new Map([[m.senderName, 1]]),
      });
      continue;
    }
    existing.emailCount += 1;
    existing.firstSeen = Math.min(existing.firstSeen, m.receivedAt);
    existing.lastSeen = Math.max(existing.lastSeen, m.receivedAt);
    existing.names.set(m.senderName, (existing.names.get(m.senderName) ?? 0) + 1);
  }

  return [...byDomain.values()]
    .map(({ names, ...summary }) => {
      const senderNames = [...names.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => name);
      // The most common sender name is usually the brand name.
      return { ...summary, displayName: senderNames[0], senderNames };
    })
    .sort((a, b) => b.emailCount - a.emailCount);
}
