import "server-only";
import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import { z } from "zod";
import { MOVES, SCENARIOS, TRICKS, TWO_SIDED, type CallLength, type Choice, type Session } from "../types";
import { apiKey } from "./sarvam";

/**
 * The whole call lives in an encrypted token the browser holds and sends back, so nothing is stored
 * on a server. Nobody can edit the conversation, use the API as a free chatbot, or peek at whether a
 * mystery call is a scam.
 */
const MAX_AGE_MS = 60 * 60 * 1000;

const sessionSchema = z.object({
  id: z.string(),
  lang: z.string(),
  scenario: z.enum(SCENARIOS),
  mystery: z.boolean(),
  genuine: z.boolean(),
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
const keyFor = (purpose: string) => createHmac("sha256", apiKey()).update(`asli-ya-nakli:${purpose}`).digest();

export function keyedHash(purpose: string, value: string): Buffer {
  return createHmac("sha256", keyFor(purpose)).update(value).digest();
}

export function newSession(lang: string, choice: Choice, length: CallLength): Session {
  const mystery = choice === "mystery";
  return {
    id: randomUUID(),
    lang,
    scenario: mystery ? TWO_SIDED[randomInt(TWO_SIDED.length)] : choice,
    mystery,
    genuine: mystery && randomInt(2) === 0,
    length,
    startedAt: Date.now(),
    code: String(randomInt(100_000, 1_000_000)),
    turns: [],
    outcome: null,
  };
}

const CIPHER = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export function seal(session: Session): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(CIPHER, keyFor("session"), iv, { authTagLength: TAG_BYTES });
  const hidden = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), hidden]).toString("base64url");
}

export function open(token: unknown): Session | null {
  if (typeof token !== "string" || token.length > 80_000) return null;
  const bytes = Buffer.from(token, "base64url");
  if (bytes.length <= IV_BYTES + TAG_BYTES) return null;
  const key = keyFor("session");
  try {
    const decipher = createDecipheriv(CIPHER, key, bytes.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES });
    decipher.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const text = Buffer.concat([decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString("utf8");
    const session = sessionSchema.parse(JSON.parse(text));
    return Date.now() - session.startedAt > MAX_AGE_MS ? null : session;
  } catch {
    return null;
  }
}
