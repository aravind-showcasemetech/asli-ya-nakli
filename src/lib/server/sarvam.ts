import "server-only";

/** The only file that talks to Sarvam. The key is read here and never leaves the server. */
const BASE_URL = "https://api.sarvam.ai";

export class SarvamError extends Error {
  constructor(
    readonly status: number,
    readonly service: string,
  ) {
    super(`Sarvam ${service} failed with ${status}`);
  }
}

export class MissingKeyError extends Error {
  constructor() {
    super("SARVAM_API_KEY is not set. Add it to .env.local, or to the project's environment variables on Vercel.");
  }
}

export function apiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new MissingKeyError();
  return key;
}

async function post(service: string, path: string, body: object | FormData, timeoutMs: number, retry = true) {
  const isForm = body instanceof FormData;
  const send = async () => {
    try {
      return await fetch(BASE_URL + path, {
        method: "POST",
        headers: {
          "api-subscription-key": apiKey(),
          ...(isForm ? {} : { "Content-Type": "application/json" }),
        },
        body: isForm ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") throw new SarvamError(504, service);
      throw new SarvamError(502, service);
    }
  };
  let response = await send();
  // One retry for a busy or failing service. Anything else will not fix itself.
  if (retry && (response.status === 429 || response.status >= 500)) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    response = await send();
  }
  if (!response.ok) throw new SarvamError(response.status, service);
  return response.json();
}

/** Saaras: speech to text. The language is always sent; left to guess, it can pick a neighbour. */
export async function transcribe(audio: Blob, languageCode: string, keyterms: string[]): Promise<string> {
  const form = new FormData();
  const type = audio.type.split(";")[0] || "audio/webm";
  const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  form.append("file", new Blob([audio], { type }), `reply.${extension}`);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", languageCode);
  form.append("keyterms", JSON.stringify(keyterms));
  const data = await post("speech-to-text", "/speech-to-text", form, 15_000);
  return String(data.transcript ?? "").trim();
}

/** Bulbul: text to speech, as base64 MP3. */
export async function speak(
  text: string,
  languageCode: string,
  speaker: string,
  { model = "bulbul:v4-flash", pace = 1, timeoutMs = 15_000, retry = true } = {},
): Promise<string> {
  const data = await post(
    "text-to-speech",
    "/text-to-speech",
    { text, language_code: languageCode, model, speaker, pace, output_audio_codec: "mp3" },
    timeoutMs,
    retry,
  );
  const audio = data.audios?.[0];
  if (typeof audio !== "string") throw new SarvamError(502, "text-to-speech");
  return audio;
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * Sarvam 105B with a JSON schema. Returns null for a reply that is cut short or is not JSON, so
 * whoever asked can try again. What does come back must still be validated.
 */
export async function chatJson(options: {
  model: "sarvam-105b" | "sarvam-105b-conversations";
  messages: ChatMessage[];
  schema: object;
  maxTokens: number;
  temperature: number;
}): Promise<unknown> {
  const data = await post(
    "chat",
    "/v2/chat/completions",
    {
      model: options.model,
      messages: options.messages,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      reasoning_effort: null,
      response_format: {
        type: "json_schema",
        json_schema: { name: "reply", strict: true, schema: options.schema },
      },
    },
    25_000,
  );
  const choice = data.choices?.[0];
  try {
    return JSON.parse(choice.message.content);
  } catch {
    console.warn(`Sarvam chat reply was not JSON (finish: ${choice?.finish_reason})`);
    return null;
  }
}

type Answer = { noul?: number; choice?: string; confidence?: number };

/** Sarvam Prism: typed decisions with a probability for each. */
export async function decide(state: object, questions: Record<string, object>): Promise<Record<string, Answer>> {
  const data = await post("decisions", "/v2/systemone", { model: "sarvam-prism", state, questions }, 10_000);
  return data.answers ?? {};
}
