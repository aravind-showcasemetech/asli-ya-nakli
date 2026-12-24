import { callLanguage } from "@/lib/languages";
import { SCENARIO } from "@/lib/scenarios";
import { answerPlayer } from "@/lib/server/call";
import { fail, guarded } from "@/lib/server/http";
import { allow } from "@/lib/server/limits";
import { transcribe } from "@/lib/server/sarvam";
import { open } from "@/lib/server/session";

export const maxDuration = 60;

/** Thirty seconds of phone-quality audio is well under this. */
const MAX_AUDIO_BYTES = 2_000_000;

export async function POST(request: Request) {
  return guarded(request, async () => {
    const form = await request.formData().catch(() => null);
    const session = open(form?.get("token"));
    if (!form || !session) return fail("expired");
    const language = callLanguage(session.lang);
    if (!language || session.outcome) return fail("bad_request");
    if (!(await allow("turn", request))) return fail("busy");

    const audio = form.get("audio");
    const text = form.get("text");
    let said = "";
    if (audio instanceof File) {
      if (audio.size > MAX_AUDIO_BYTES) return fail("bad_request");
      const scenario = SCENARIO[session.scenario];
      said = await transcribe(audio, language.code, [scenario.org, scenario.callerName, "OTP", "KYC", "scam", "1930"]);
    } else if (typeof text === "string") {
      said = text.trim();
    }
    return Response.json(await answerPlayer(session, language, said));
  });
}
