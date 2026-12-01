import "server-only";
import { getToken } from "next-auth/jwt";

/**
 * Read the user's Google access token from the encrypted session cookie.
 * Server-only: route handlers call this; the token never goes to the browser.
 *
 * Returns null if the user isn't signed in, didn't grant Gmail access,
 * or the token is about to expire (they need to sign in again).
 */
function readToken(req: Request) {
  return getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie: new URL(req.url).protocol === "https:",
  });
}

/** True if the request comes from a signed-in user (Gmail token may have expired). */
export async function isSignedIn(req: Request): Promise<boolean> {
  return Boolean(await readToken(req));
}

export async function getGmailToken(req: Request): Promise<string | null> {
  const token = await readToken(req);
  if (!token?.accessToken || !token.hasGmail) return null;

  const expiresAtMs = (token.accessTokenExpiresAt ?? 0) * 1000;
  if (expiresAtMs && expiresAtMs < Date.now() + 60_000) return null;

  return token.accessToken;
}

function envInt(name: string, fallback: number, min: number, max: number): number {
  const n = Number(process.env[name] ?? fallback);
  return Number.isFinite(n) ? Math.min(Math.max(Math.floor(n), min), max) : fallback;
}

/**
 * listMax: how many recent email IDs to list (cheap).
 * readMax: how many of those to actually read (slow), spread evenly across the list.
 */
export function scanLimits(): { listMax: number; readMax: number } {
  const readMax = envInt("SCAN_MAX_MESSAGES", 1000, 50, 2000);
  const listMax = envInt("SCAN_LIST_MAX", 10000, readMax, 20000);
  return { listMax, readMax };
}
