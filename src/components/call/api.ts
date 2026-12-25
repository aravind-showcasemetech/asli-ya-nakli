import type { CallReply, Report, Verdict } from "@/lib/types";

export type CallError = "busy" | "limit" | "expired" | "general";

export class CallFailed extends Error {
  constructor(readonly reason: CallError) {
    super(reason);
  }
}

async function send<T>(path: string, body: object | FormData): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api/call/${path}`, {
      method: "POST",
      headers: isForm ? undefined : { "Content-Type": "application/json" },
      body: isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new CallFailed("general");
  }
  if (!response.ok) {
    const { error } = await response.json().catch(() => ({ error: "" }));
    throw new CallFailed(error === "busy" || error === "limit" || error === "expired" ? error : "general");
  }
  return response.json();
}

export type Opened = CallReply & { code: string; caller: { name: string; org: string } };

export const startCall = (lang: string, scenario: string, length: string) =>
  send<Opened>("start", { lang, scenario, length });

export const rewindCall = (token: string, turn: number) => send<Opened>("rewind", { token, turn });

export const getReport = (token: string, verdict?: Verdict) =>
  send<{ report: Report; token: string }>("debrief", { token, verdict });

export function sendReply(token: string, reply: Blob | string | null) {
  const form = new FormData();
  form.append("token", token);
  if (reply instanceof Blob) form.append("audio", reply, "reply");
  else form.append("text", reply ?? "");
  return send<CallReply>("turn", form);
}
