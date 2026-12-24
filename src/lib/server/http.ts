import "server-only";
import { MissingKeyError, SarvamError } from "./sarvam";

export type ApiErrorCode = "bad_request" | "expired" | "busy" | "limit" | "unavailable";

const STATUS: Record<ApiErrorCode, number> = {
  bad_request: 400,
  expired: 410,
  busy: 429,
  limit: 429,
  unavailable: 503,
};

export function fail(code: ApiErrorCode): Response {
  return Response.json({ error: code }, { status: STATUS[code] });
}

/** Browsers send this header; it keeps other sites from spending our credits through a visitor. */
export function isCrossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return site !== null && site !== "same-origin";
}

/** Runs a handler and turns any failure into a plain code. Logs never contain what was said. */
export async function guarded(request: Request, handler: () => Promise<Response>): Promise<Response> {
  if (isCrossSite(request)) return fail("bad_request");
  try {
    return await handler();
  } catch (error) {
    if (error instanceof SarvamError) {
      console.error(error.message);
      return fail(error.status === 429 ? "busy" : "unavailable");
    }
    if (error instanceof MissingKeyError) {
      console.error(error.message);
      return fail("unavailable");
    }
    console.error("Request failed:", error instanceof Error ? error.name : "unknown");
    return fail("unavailable");
  }
}
