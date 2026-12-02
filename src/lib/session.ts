import "server-only";
import { createHmac } from "node:crypto";
import { getToken } from "next-auth/jwt";

/** Decrypt the session cookie. Server-only; the token never goes to the browser. */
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

/**
 * A stable, anonymous id for the signed-in user: a keyed hash of their Google
 * account id. We never store their email, and this can't be reversed without
 * our secret. Returns null if not signed in.
 */
export async function getUserId(req: Request): Promise<string | null> {
  const token = await readToken(req);
  if (!token?.sub) return null;
  const key = process.env.USER_ID_SECRET || process.env.AUTH_SECRET;
  if (!key) throw new Error("USER_ID_SECRET or AUTH_SECRET must be set");
  return createHmac("sha256", key).update(`google:${token.sub}`).digest("hex");
}

/**
 * The user's Google access token, for calling Gmail from the server.
 * Null if not signed in, Gmail access wasn't granted, or the token is about
 * to expire (they need to sign in again).
 */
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
