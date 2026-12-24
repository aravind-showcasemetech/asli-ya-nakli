import { describe, expect, it } from "vitest";
import { isOverTime, stageOf } from "@/lib/server/caller";
import { rewind } from "@/lib/server/call";
import { isCrossSite } from "@/lib/server/http";
import { rule } from "@/lib/server/referee";
import { newSession, open, seal } from "@/lib/server/session";

describe("session token", () => {
  it("comes back unchanged", () => {
    const session = newSession("te", "kyc", "full");
    expect(open(seal(session))).toEqual(session);
  });

  it("is refused when edited, unsigned, old or nonsense", () => {
    const session = newSession("te", "kyc", "full");
    const [, signature] = seal(session).split(".");
    const edited = Buffer.from(JSON.stringify({ ...session, outcome: "spotted" })).toString("base64url");
    expect(open(`${edited}.${signature}`)).toBeNull();
    expect(open(edited)).toBeNull();
    expect(open(seal({ ...session, startedAt: Date.now() - 2 * 60 * 60 * 1000 }))).toBeNull();
    expect(open(null)).toBeNull();
    expect(open("a.b.c")).toBeNull();
  });
});

describe("referee", () => {
  const answers = (gave: number, caught: number, choice = "asking") => ({
    gave: { noul: gave },
    caught: { noul: caught },
    move: { choice },
  });

  it("does not end the call on a question", () => {
    expect(rule(answers(0.03, 0.07), false)).toEqual({ move: "asking", outcome: null });
  });

  it("ends it when the player gives in or catches it", () => {
    expect(rule(answers(0.95, 0.03, "sharing"), false).outcome).toBe("fell");
    expect(rule(answers(0.02, 0.98, "refusing"), false).outcome).toBe("spotted");
  });

  it("does not punish someone who repeats a number while refusing", () => {
    expect(rule(answers(0.2, 0.4, "refusing"), true)).toEqual({ move: "refusing", outcome: null });
  });

  it("treats an unsure 'sharing' as wavering", () => {
    expect(rule(answers(0.4, 0.03, "sharing"), false)).toEqual({ move: "believing", outcome: null });
  });
});

describe("call timing", () => {
  const session = { ...newSession("te", "kyc", "full"), turns: [{ who: "caller" as const, text: "a", trick: "fear" as const, at: 0 }] };
  const after = (seconds: number) => session.startedAt + seconds * 1000;

  it("builds up through the stages", () => {
    expect(stageOf(newSession("te", "kyc", "full"))).toBe("opening");
    expect(stageOf(session, after(10))).toBe("story");
    expect(stageOf(session, after(70))).toBe("pressure");
    expect(stageOf(session, after(120))).toBe("ask");
  });

  it("stops a three minute call before five minutes", () => {
    expect(isOverTime(session, after(200))).toBe(false);
    expect(isOverTime(session, after(299))).toBe(true);
  });
});

describe("rewind", () => {
  const session = newSession("te", "kyc", "full");
  session.turns = [
    { who: "caller", text: "one", trick: "trust", at: 0 },
    { who: "player", text: "yes", move: "believing", at: 5 },
    { who: "caller", text: "two", trick: "fear", at: 9 },
  ];
  session.outcome = "fell";

  it("returns to the line before the reply, with the call live again", () => {
    expect(rewind(session, 1)).toMatchObject({ length: "moment", outcome: null, turns: [{ text: "one" }] });
  });

  it("refuses a turn that is not a reply", () => {
    expect(rewind(session, 0)).toBeNull();
    expect(rewind(session, 2)).toBeNull();
    expect(rewind(session, 99)).toBeNull();
  });
});

it("turns away requests made from other sites", () => {
  const from = (site: string) => isCrossSite(new Request("https://x.test", { headers: { "sec-fetch-site": site } }));
  expect(from("cross-site")).toBe(true);
  expect(from("same-origin")).toBe(false);
});
