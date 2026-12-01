import { GmailAuthError, listMessageIds } from "@/lib/gmail";
import { getGmailToken, scanLimit } from "@/lib/session";

/** Step 1 of a scan: list recent message IDs. The browser then fetches them in batches. */
export async function POST(req: Request) {
  const token = await getGmailToken(req);
  if (!token) return Response.json({ error: "reauth" }, { status: 401 });

  try {
    const ids = await listMessageIds(token, scanLimit());
    return Response.json({ ids });
  } catch (err) {
    if (err instanceof GmailAuthError) {
      return Response.json({ error: "reauth" }, { status: 401 });
    }
    console.error("scan/ids failed", err);
    return Response.json({ error: "gmail_failed" }, { status: 502 });
  }
}
