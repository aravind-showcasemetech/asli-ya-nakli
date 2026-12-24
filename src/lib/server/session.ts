import "server-only";
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { MOVES, SCENARIOS, TRICKS, type CallLength, type ScenarioId, type Session } from "../types";
import { apiKey } from "./sarvam";

/**
 * The whole call lives in a signed token the browser holds and sends back, so nothing is stored on
 * a server. The signature stops anyone editing the conversation or using the API as a free chatbot.
 */
const MAX_AGE_MS = 60 * 60 * 1000;

const sessionSchema = z.object({
  id: z.string(),
  lang: z.string(),
  scenario: z.enum(SCENARIOS),
  length: z.enum(["quick", "full", "moment"]),
  startedAt: z.number(),
  code: z.string(),
  turns: z.array(
    z.discriminatedUnion("who", [
      z.object({ who: z.literal("caller"), text: z.string(), trick: z.enum(TRICKS), at: z.number() }),
      z.object({ who: z.literal("player"), text: z.string(), move: z.enum(MOVES), at: z.number() }),
    ]),
  ),
  outcome: z.enum(["fell", "spotted", "hungup", "survived"]).nullable(),
});

/** Separate keys per purpose, all derived from the one secret the app already needs. */
export function keyedHash(purpose: string, value: string): Buffer {
  const key = createHmac("sha256", apiKey()).update(`asli-ya-nakli:${purpose}`).digest();
  return createHmac("sha256", key).update(value).digest();
}

export function newSession(lang: string, scenario: ScenarioId, length: CallLength): Session {
  return {
    id: randomUUID(),
    lang,
    scenario,
    length,
    startedAt: Date.now(),
    code: String(randomInt(100_000, 1_000_000)),
    turns: [],
    outcome: null,
  };
}

export function seal(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${keyedHash("session", payload).toString("base64url")}`;
}

export function open(token: unknown): Session | null {
  if (typeof token !== "string" || token.length > 60_000) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = keyedHash("session", payload);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const session = sessionSchema.parse(JSON.parse(Buffer.from(payload, "base64url").toString()));
    return Date.now() - session.startedAt > MAX_AGE_MS ? null : session;
  } catch {
    return null;
  }
}
