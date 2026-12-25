import { z } from "zod";
import { callLanguage } from "@/lib/languages";
import { callerOf } from "@/lib/scenarios";
import { rewind, showsCode } from "@/lib/server/call";
import { fail, guarded } from "@/lib/server/http";
import { allow } from "@/lib/server/limits";
import { open, seal } from "@/lib/server/session";
import { speakAsCaller } from "@/lib/server/voice";

export const maxDuration = 60;

const bodySchema = z.object({ token: z.string(), turn: z.number().int().min(1) });

export async function POST(request: Request) {
  return guarded(request, async () => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return fail("bad_request");
    const session = open(body.data.token);
    if (!session) return fail("expired");
    const again = rewind(session, body.data.turn);
    const language = callLanguage(session.lang);
    const line = again?.turns.at(-1);
    if (!again || !language || line?.who !== "caller") return fail("bad_request");
    if (!(await allow("turn", request))) return fail("busy");
    const audio = await speakAsCaller(session.scenario, language, line.text, line.trick);
    return Response.json({
      token: seal(again),
      heard: null,
      line: line.text,
      audio,
      outcome: null,
      showCode: showsCode(again, "ask"),
      code: again.code,
      caller: callerOf(again),
    });
  });
}
