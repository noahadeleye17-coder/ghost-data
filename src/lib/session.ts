import "server-only";
import { getToken } from "next-auth/jwt";

/**
 * Read the user's Google access token from the encrypted session cookie.
 * Server-only: route handlers call this; the token never goes to the browser.
 *
 * Returns null if the user isn't signed in, didn't grant Gmail access,
 * or the token is about to expire (they need to sign in again).
 */
export async function getGmailToken(req: Request): Promise<string | null> {
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie: new URL(req.url).protocol === "https:",
  });
  if (!token?.accessToken || !token.hasGmail) return null;

  const expiresAtMs = (token.accessTokenExpiresAt ?? 0) * 1000;
  if (expiresAtMs && expiresAtMs < Date.now() + 60_000) return null;

  return token.accessToken;
}

export function scanLimit(): number {
  const n = Number(process.env.SCAN_MAX_MESSAGES ?? 1000);
  return Number.isFinite(n) ? Math.min(Math.max(Math.floor(n), 50), 2000) : 1000;
}
