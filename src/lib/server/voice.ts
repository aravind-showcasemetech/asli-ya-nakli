import "server-only";
import type { CallLanguage } from "../languages";
import { SCENARIO } from "../scenarios";
import type { ScenarioId, Trick } from "../types";
import { speak } from "./sarvam";

/**
 * How the caller sounds. Every line can be spoken by the standard voice model. When
 * EXPRESSIVE_VOICE_MODEL is set, the tense lines are acted out by that model, and the standard one
 * takes over whenever it is slow or unavailable.
 */
type Emotion = "angry" | "fear" | "happy" | "whisper";

/** Long enough for a normal answer, short enough that the fallback still feels like a call. */
const EXPRESSIVE_TIMEOUT_MS = 3500;
/** The model refuses longer text, counting the emotion tag. */
const EXPRESSIVE_MAX_CHARS = 480;

const expressiveModel = () => process.env.EXPRESSIVE_VOICE_MODEL?.trim() || null;

/** The prize call, the one children are likeliest to pick, is only ever cheerful. */
export function emotionFor(scenario: ScenarioId, trick: Trick): Emotion | null {
  if (scenario === "prize") return trick === "greed" || trick === "urgency" ? "happy" : null;
  if (trick === "secrecy") return "whisper";
  if (trick === "greed") return "happy";
  if (trick === "fear" || trick === "urgency") return scenario === "police" ? "angry" : "fear";
  return null;
}

/** One voice for the whole call, so the caller never turns into someone else between lines. */
export function voiceFor(scenario: ScenarioId, language: CallLanguage, expressive: boolean) {
  const kind = SCENARIO[scenario].voice;
  const usual = language.voices[kind];
  if (!expressive || !language.expressive) return { speaker: usual, canAct: expressive };
  const speaker = language.expressive[kind];
  return { speaker: speaker ?? usual, canAct: speaker !== null };
}

/** Speaks a caller's line. Null if speech fails: captions without a voice beat a dropped call. */
export async function speakAsCaller(scenario: ScenarioId, language: CallLanguage, text: string, trick: Trick) {
  const model = expressiveModel();
  const { speaker, canAct } = voiceFor(scenario, language, model !== null);
  const emotion = emotionFor(scenario, trick);
  if (model && canAct && emotion && text.length <= EXPRESSIVE_MAX_CHARS) {
    const acted = await speak(`<${emotion}>${text}`, language.code, speaker, {
      model,
      timeoutMs: EXPRESSIVE_TIMEOUT_MS,
      retry: false,
    }).catch(() => null);
    if (acted) return acted;
    console.warn("Expressive voice unavailable, using the standard one");
  }
  return speak(text, language.code, speaker, { pace: 1.05 }).catch(() => null);
}
