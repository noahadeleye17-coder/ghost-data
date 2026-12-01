import { GmailAuthError, listMessageIds } from "@/lib/gmail";
import { getGmailToken, scanLimits } from "@/lib/session";

/**
 * Pick `count` items spread evenly across `items`, keeping the first one.
 * Gmail lists newest first, so this covers the whole time range, not just recent weeks.
 */
function spread<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items;
  const step = items.length / count;
  return Array.from({ length: count }, (_, i) => items[Math.floor(i * step)]);
}

/**
 * Step 1 of a scan: list recent message IDs (cheap) and pick which ones to read.
 * The browser then fetches those in batches.
 */
export async function POST(req: Request) {
  const token = await getGmailToken(req);
  if (!token) return Response.json({ error: "reauth" }, { status: 401 });

  try {
    const { listMax, readMax } = scanLimits();
    const all = await listMessageIds(token, listMax);
    return Response.json({ ids: spread(all, readMax), listed: all.length });
  } catch (err) {
    if (err instanceof GmailAuthError) {
      return Response.json({ error: "reauth" }, { status: 401 });
    }
    console.error("scan/ids failed", err);
    return Response.json({ error: "gmail_failed" }, { status: 502 });
  }
}
