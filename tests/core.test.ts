import { describe, expect, it } from "vitest";
import { redactNumbers, REDACTED } from "@/lib/redact";
import { findWeakSpot, pickMoments, scoreCall } from "@/lib/score";
import type { Move, Session, Trick, Turn } from "@/lib/types";

function call(outcome: Session["outcome"], ...pairs: [Trick, Move][]): Session {
  const turns = pairs.flatMap(([trick, move], i): Turn[] => [
    { who: "caller", text: `line ${i}`, trick, at: i * 10 },
    { who: "player", text: `reply ${i}`, move, at: i * 10 + 5 },
  ]);
  return { id: "x", lang: "te", scenario: "kyc", mystery: false, genuine: false, length: "full", startedAt: Date.now(), code: "123456", turns, outcome };
}

describe("redactNumbers", () => {
  it.each(["my code is 482193", "4821 9345 6677 8899", "4-8-2-1", "౪౮౨౧౯౩", "४८२१९३"])("removes %s", (text) => {
    const result = redactNumbers(text);
    expect(result.found).toBe(true);
    expect(result.text).toContain(REDACTED);
    expect(result.text).not.toMatch(/\p{Nd}{2}/u);
  });

  it("keeps short numbers people say in conversation", () => {
    expect(redactNumbers("I have 2 accounts, 10 minutes")).toEqual({ text: "I have 2 accounts, 10 minutes", found: false });
  });

  it.each(["I will report you to 1930", "౧౯౩౦ కి ఫోన్ చేస్తాను"])("keeps the helpline number: %s", (text) => {
    expect(redactNumbers(text)).toEqual({ text, found: false });
  });
});

describe("scoreCall", () => {
  it("rewards catching it over surviving, and surviving over falling for it", () => {
    const [spotted, hungup, survived, fell] = (["spotted", "hungup", "survived", "fell"] as const).map((o) =>
      scoreCall(call(o, ["fear", "asking"])),
    );
    expect(spotted).toBeGreaterThan(hungup);
    expect(hungup).toBeGreaterThan(survived);
    expect(survived).toBeGreaterThan(fell);
  });

  it("never drops below 5", () => {
    expect(scoreCall(call("fell", ...Array<[Trick, Move]>(9).fill(["fear", "sharing"])))).toBe(5);
  });
});

describe("mystery call", () => {
  const honest = { ...call("survived", ["trust", "believing"]), mystery: true, genuine: true };

  it("never finds a trick or a slip in an honest call", () => {
    expect(findWeakSpot(honest)).toBeNull();
    expect(pickMoments(honest)).toEqual([]);
  });

  it("rewards the right answer, and is kinder about doubting than about believing a scammer", () => {
    const scam = call("hungup", ["fear", "asking"]);
    expect(scoreCall(honest, "real")).toBe(100);
    expect(scoreCall(scam, "fake")).toBe(scoreCall(scam));
    expect(scoreCall(honest, "fake")).toBeGreaterThan(scoreCall(scam, "real"));
  });
});

describe("findWeakSpot", () => {
  it("is the trick used just before the slips, with sharing counted double", () => {
    expect(findWeakSpot(call("fell", ["trust", "believing"], ["greed", "refusing"], ["urgency", "sharing"]))).toBe("urgency");
  });

  it("is null when nothing worked", () => {
    expect(findWeakSpot(call("spotted", ["fear", "asking"], ["fear", "refusing"]))).toBeNull();
  });
});

describe("pickMoments", () => {
  it("shows the worst slips in the order they happened", () => {
    const session = call("fell", ["trust", "believing"], ["fear", "believing"], ["fear", "believing"], ["urgency", "sharing"]);
    expect(pickMoments(session, 2)).toEqual([1, 7]);
  });

  it("praises the last refusal when there were no slips", () => {
    expect(pickMoments(call("hungup", ["fear", "refusing"], ["urgency", "refusing"], ["trust", "neutral"]))).toEqual([3]);
  });
});
