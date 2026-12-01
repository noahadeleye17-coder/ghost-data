import { z } from "zod";
import { getMessages, GmailAuthError } from "@/lib/gmail";
import { getGmailToken } from "@/lib/session";
import { MAX_BATCH } from "@/lib/scan-config";

const Body = z.object({
  ids: z
    .array(z.string().regex(/^[A-Za-z0-9]{1,64}$/))
    .min(1)
    .max(MAX_BATCH),
});

/** Step 2 of a scan: fetch sender + date for one batch of message IDs. */
export async function POST(req: Request) {
  const token = await getGmailToken(req);
  if (!token) return Response.json({ error: "reauth" }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });

  try {
    const messages = await getMessages(parsed.data.ids, token);
    return Response.json({ messages });
  } catch (err) {
    if (err instanceof GmailAuthError) {
      return Response.json({ error: "reauth" }, { status: 401 });
    }
    console.error("scan/messages failed", err);
    return Response.json({ error: "gmail_failed" }, { status: 502 });
  }
}
