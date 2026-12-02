import "server-only";
import { z } from "zod";
import { DbNotConfiguredError } from "./db";
import { getUserId } from "./session";

/** Run a handler for the signed-in user, turning known failures into clean JSON errors. */
export async function withUser(
  req: Request,
  handler: (userId: string) => Promise<Response>,
): Promise<Response> {
  const userId = await getUserId(req);
  if (!userId) return Response.json({ error: "signin" }, { status: 401 });
  try {
    return await handler(userId);
  } catch (err) {
    if (err instanceof DbNotConfiguredError) {
      return Response.json({ error: "db_not_configured" }, { status: 503 });
    }
    console.error(err);
    return Response.json({ error: "server_error" }, { status: 500 });
  }
}

export const DomainSchema = z.string().min(3).max(253).regex(/^[a-z0-9.-]+$/);
