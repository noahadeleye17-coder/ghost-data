import { z } from "zod";
import { getMessages, GmailAuthError } from "@/lib/gmail";
import { getGmailToken } from "@/lib/session";
import { MAX_BATCH } from "@/lib/scan-config";

const Body = z.object({
  ids: z
    .array(z.string().regex(/^[A-Za-z0-9]{1,64}$/))
    .min(1)
    .max(MAX_BATCH),
  /** Companies the user asked to delete their data, and when. See applyEvidence. */
  watch: z
    .array(
      z.object({
        domain: z.string().min(3).max(253),
        since: z.number().int().nonnegative(),
      }),
    )
    .max(500)
    .default([]),
});

/** Step 2 of a scan: fetch sender + date for one batch of message IDs. */
export async function POST(req: Request) {
  const token = await getGmailToken(req);
  if (!token) return Response.json({ error: "reauth" }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });

  try {
    const watch = new Map(parsed.data.watch.map((w) => [w.domain, w.since]));
    const messages = await getMessages(parsed.data.ids, token, watch);
    return Response.json({ messages });
  } catch (err) {
    if (err instanceof GmailAuthError) {
      return Response.json({ error: "reauth" }, { status: 401 });
    }
    console.error("scan/messages failed", err);
    return Response.json({ error: "gmail_failed" }, { status: 502 });
  }
}
