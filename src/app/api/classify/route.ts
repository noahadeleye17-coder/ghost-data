import { z } from "zod";
import { classifyDomains } from "@/lib/classify";
import { isSignedIn } from "@/lib/session";

const Body = z.object({
  services: z
    .array(
      z.object({
        domain: z.string().min(3).max(253).regex(/^[a-z0-9.-]+$/),
        senderNames: z.array(z.string().max(100)).max(3),
      }),
    )
    .min(1)
    .max(300),
});

/** Sort sender domains into companies and categories. Signed-in users only (it spends Gemini quota). */
export async function POST(req: Request) {
  if (!(await isSignedIn(req))) return Response.json({ error: "signin" }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });

  const results = await classifyDomains(parsed.data.services);
  return Response.json({ results });
}
