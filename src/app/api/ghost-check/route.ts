import { withUser } from "@/lib/api";
import { listRequests, markChecked, openRequests, recordGhost } from "@/lib/db";
import { findGhosts } from "@/lib/ghost";
import { GmailAuthError } from "@/lib/gmail";
import { getGmailToken } from "@/lib/session";

// Reading a few hundred emails can take a while when Gmail slows us down.
export const maxDuration = 300;

/** Check whether any company emailed the user after they asked it to delete their data. */
export async function POST(req: Request) {
  return withUser(req, async (userId) => {
    const token = await getGmailToken(req);
    if (!token) return Response.json({ error: "reauth" }, { status: 401 });

    const open = await openRequests(userId);
    try {
      const { evidence, read } = await findGhosts(token, open);
      for (const r of open) {
        const found = evidence.get(r.domain);
        if (found?.length) await recordGhost(userId, r.id, found);
      }
      await markChecked(userId);
      return Response.json({ requests: await listRequests(userId), read });
    } catch (err) {
      if (err instanceof GmailAuthError) return Response.json({ error: "reauth" }, { status: 401 });
      throw err;
    }
  });
}
