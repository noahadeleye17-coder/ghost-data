import { withUser } from "@/lib/api";
import { deleteUser } from "@/lib/db";

/** Delete everything Ghost Data stores about the user. The browser then clears its storage and signs out. */
export async function DELETE(req: Request) {
  return withUser(req, async (userId) => {
    await deleteUser(userId);
    return Response.json({ ok: true });
  });
}
