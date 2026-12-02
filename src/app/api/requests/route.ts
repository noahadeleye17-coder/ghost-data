import { z } from "zod";
import { DomainSchema, withUser } from "@/lib/api";
import { CATEGORIES } from "@/lib/categories";
import { createRequest, listRequests } from "@/lib/db";

/** The signed-in user's deletion requests, with any ghost evidence. */
export async function GET(req: Request) {
  return withUser(req, async (userId) => Response.json({ requests: await listRequests(userId) }));
}

const Body = z.object({
  domain: DomainSchema,
  displayName: z.string().min(1).max(100),
  category: z.enum(CATEGORIES as [string, ...string[]]),
});

/** Record that the user has sent a deletion request (they confirm it in the UI). */
export async function POST(req: Request) {
  return withUser(req, async (userId) => {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
    const { domain, displayName, category } = parsed.data;
    await createRequest(userId, {
      domain,
      displayName,
      category: category as (typeof CATEGORIES)[number],
    });
    return Response.json({ requests: await listRequests(userId) });
  });
}
