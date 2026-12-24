import "server-only";
import { keyedHash } from "./session";

/**
 * Usage limits, so a public link cannot drain the Sarvam credits. Counts are shared through Upstash
 * Redis when it is configured, and kept per server instance otherwise. Addresses are hashed first.
 */
const DAY = 24 * 60 * 60;

const LIMITS = {
  start: { max: 15, seconds: DAY },
  turn: { max: 25, seconds: 60 },
  debrief: { max: 20, seconds: DAY },
} as const;

const memory = new Map<string, { count: number; expires: number }>();

function countInMemory(key: string, seconds: number): number {
  const now = Date.now();
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.expires < now) memory.delete(k);
  }
  const entry = memory.get(key);
  if (!entry || entry.expires < now) {
    memory.set(key, { count: 1, expires: now + seconds * 1000 });
    return 1;
  }
  return ++entry.count;
}

async function count(key: string, seconds: number): Promise<number> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return countInMemory(key, seconds);
  try {
    const response = await fetch(`${url}/multi-exec`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify([
        ["SET", key, 0, "EX", seconds, "NX"],
        ["INCR", key],
      ]),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Upstash ${response.status}`);
    const results = (await response.json()) as { result: number }[];
    return Number(results[1].result);
  } catch (error) {
    console.error("Shared limits unavailable, counting locally:", error instanceof Error ? error.message : error);
    return countInMemory(key, seconds);
  }
}

function visitor(request: Request): string {
  const address =
    request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  return keyedHash("visitor", address).toString("base64url").slice(0, 22);
}

export async function allow(kind: keyof typeof LIMITS, request: Request): Promise<boolean> {
  const { max, seconds } = LIMITS[kind];
  return (await count(`ayn:${kind}:${visitor(request)}`, seconds)) <= max;
}

/** The whole site's ceiling for one day. */
export async function allowSiteCall(): Promise<boolean> {
  const cap = Number(process.env.DAILY_CALL_CAP) || 120;
  const day = new Date().toISOString().slice(0, 10);
  return (await count(`ayn:site:${day}`, DAY)) <= cap;
}
