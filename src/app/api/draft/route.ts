import { z } from "zod";
import { findDemoService } from "@/data/demo-inbox";
import { CATEGORIES, CATEGORY_PROFILE } from "@/lib/categories";
import { draftRequest } from "@/lib/draft-ai";
import { isSignedIn } from "@/lib/session";
import type { Category } from "@/lib/types";

const Body = z.object({
  domain: z.string().min(3).max(253).regex(/^[a-z0-9.-]+$/),
  name: z.string().min(1).max(60),
  category: z.enum(CATEGORIES as [Category, ...Category[]]),
});

/**
 * Draft a deletion request for one company.
 *
 * Signed-in users can draft for any company. Demo companies work without
 * signing in, using our own copy of their details, so the demo can show the
 * AI at work without letting anyone spend our Gemini quota on anything else.
 * Drafts are cached per company, so the demo costs at most one call each.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });

  let { domain, name, category } = parsed.data;
  const demo = findDemoService(domain);
  if (demo) {
    ({ domain, displayName: name, category } = demo);
  } else if (!(await isSignedIn(req))) {
    return Response.json({ error: "signin" }, { status: 401 });
  }

  const draft = await draftRequest({
    domain,
    name,
    category,
    estDataHeld: CATEGORY_PROFILE[category].estDataHeld,
  });
  return Response.json(draft);
}
