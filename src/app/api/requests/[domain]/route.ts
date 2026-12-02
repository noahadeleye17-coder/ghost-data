import { z } from "zod";
import { DomainSchema, withUser } from "@/lib/api";
import { deleteRequest, listRequests, setStatus } from "@/lib/db";

const Body = z.object({ status: z.enum(["requested", "confirmed_deleted"]) });

/** Mark a request as confirmed deleted (or back to requested). Ghost status is set by detection only. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/requests/[domain]">) {
  return withUser(req, async (userId) => {
    const domain = DomainSchema.safeParse((await ctx.params).domain);
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!domain.success || !body.success) {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    await setStatus(userId, domain.data, body.data.status);
    return Response.json({ requests: await listRequests(userId) });
  });
}

/** Undo a request. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/requests/[domain]">) {
  return withUser(req, async (userId) => {
    const domain = DomainSchema.safeParse((await ctx.params).domain);
    if (!domain.success) return Response.json({ error: "bad_request" }, { status: 400 });
    await deleteRequest(userId, domain.data);
    return Response.json({ requests: await listRequests(userId) });
  });
}
