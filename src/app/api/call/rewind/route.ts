import { z } from "zod";
import { callLanguage } from "@/lib/languages";
import { SCENARIO } from "@/lib/scenarios";
import { rewind } from "@/lib/server/call";
import { fail, guarded } from "@/lib/server/http";
import { allow } from "@/lib/server/limits";
import { speak } from "@/lib/server/sarvam";
import { open, seal } from "@/lib/server/session";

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
    if (!again || !language || !line) return fail("bad_request");
    if (!(await allow("turn", request))) return fail("busy");
    const speaker = language.voices[SCENARIO[session.scenario].voice];
    const audio = await speak(line.text, language.code, speaker, 1.05).catch(() => null);
    return Response.json({
      token: seal(again),
      heard: null,
      line: line.text,
      audio,
      outcome: null,
      asking: true,
      code: again.code,
    });
  });
}
