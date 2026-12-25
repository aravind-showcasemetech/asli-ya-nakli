import { z } from "zod";
import { callLanguage } from "@/lib/languages";
import { callerOf } from "@/lib/scenarios";
import { openCall } from "@/lib/server/call";
import { fail, guarded } from "@/lib/server/http";
import { allow, allowSiteCall } from "@/lib/server/limits";
import { newSession } from "@/lib/server/session";
import { CHOICES } from "@/lib/types";

export const maxDuration = 60;

const bodySchema = z.object({
  lang: z.string(),
  scenario: z.enum(CHOICES),
  length: z.enum(["quick", "full"]),
});

export async function POST(request: Request) {
  return guarded(request, async () => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    const language = body.success ? callLanguage(body.data.lang) : undefined;
    if (!body.success || !language) return fail("bad_request");
    if (!(await allow("start", request)) || !(await allowSiteCall())) return fail("limit");
    const session = newSession(language.slug, body.data.scenario, body.data.length);
    return Response.json({ ...(await openCall(session, language)), code: session.code, caller: callerOf(session) });
  });
}
