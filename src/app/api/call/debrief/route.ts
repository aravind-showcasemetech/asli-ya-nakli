import { z } from "zod";
import { callLanguage } from "@/lib/languages";
import { writeReport } from "@/lib/server/coach";
import { fail, guarded } from "@/lib/server/http";
import { allow } from "@/lib/server/limits";
import { open, seal } from "@/lib/server/session";
import { VERDICTS } from "@/lib/types";

export const maxDuration = 60;

const bodySchema = z.object({ token: z.string(), verdict: z.enum(VERDICTS).optional() });

export async function POST(request: Request) {
  return guarded(request, async () => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    const session = open(body.data?.token);
    if (!session) return fail("expired");
    const language = callLanguage(session.lang);
    if (!language) return fail("bad_request");
    // Someone who gave the code away has already answered the question.
    const verdict = session.mystery && session.outcome !== "fell" ? body.data?.verdict : null;
    if (verdict === undefined) return fail("bad_request");
    if (!(await allow("debrief", request))) return fail("limit");
    // A call with no outcome yet is one the player ended by hanging up.
    const finished = { ...session, outcome: session.outcome ?? ("hungup" as const) };
    return Response.json({ report: await writeReport(finished, language, verdict), token: seal(finished) });
  });
}
