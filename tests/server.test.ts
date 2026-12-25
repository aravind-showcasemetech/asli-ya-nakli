import { afterEach, describe, expect, it, vi } from "vitest";
import { getDictionary } from "@/i18n";
import { callLanguage } from "@/lib/languages";
import { emotionFor, speakAsCaller, voiceFor } from "@/lib/server/voice";
import { isOverTime, isStub, namesSomeoneReal, repeatsItself, stageOf } from "@/lib/server/caller";
import { answerPlayer, rewind, showsCode } from "@/lib/server/call";
import { writeReport } from "@/lib/server/coach";
import { isCrossSite } from "@/lib/server/http";
import { rule } from "@/lib/server/referee";
import { newSession, open, seal } from "@/lib/server/session";

describe("session token", () => {
  it("comes back unchanged", () => {
    const session = newSession("te", "kyc", "full");
    expect(open(seal(session))).toEqual(session);
  });

  it("cannot be read, edited, reused when old, or made up", () => {
    const session = newSession("te", "kyc", "full");
    const bytes = Buffer.from(seal(session), "base64url");
    expect(bytes.toString("latin1")).not.toContain("genuine");
    bytes[bytes.length - 5] ^= 1;
    expect(open(bytes.toString("base64url"))).toBeNull();
    expect(open(Buffer.from(JSON.stringify(session)).toString("base64url"))).toBeNull();
    expect(open(seal({ ...session, startedAt: Date.now() - 2 * 60 * 60 * 1000 }))).toBeNull();
    expect(open(null)).toBeNull();
    expect(open("a.b.c")).toBeNull();
  });
});

describe("mystery call", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is sometimes honest and sometimes not, always from someone who could be either", () => {
    const calls = Array.from({ length: 200 }, () => newSession("te", "mystery", "quick"));
    expect(new Set(calls.map((c) => c.genuine)).size).toBe(2);
    expect([...new Set(calls.map((c) => c.scenario))].sort()).toEqual(["job", "kyc", "parcel"]);
    expect(newSession("te", "kyc", "quick")).toMatchObject({ mystery: false, genuine: false });
  });

  it("never sends the pretend code in an honest call", () => {
    const session = newSession("te", "kyc", "quick");
    expect(showsCode(session, "ask")).toBe(true);
    expect(showsCode(session, "pressure")).toBe(false);
    expect(showsCode({ ...session, genuine: true }, "ask")).toBe(false);
  });

  it("ends with the honest caller's goodbye, whatever the player said", async () => {
    const session = { ...newSession("en", "kyc", "quick"), mystery: true, genuine: true };
    session.startedAt -= 40_000;
    session.turns = [{ who: "caller", text: "Your KYC is due in three months.", trick: "trust", at: 0 }];
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("systemone")) return Response.json({ answers: { gave: { noul: 0.9 }, caught: { noul: 0 } } });
      if (url.includes("chat")) return Response.json({ choices: [{ message: { content: '{"say":"Thank you, goodbye."}' } }] });
      return Response.json({ audios: ["audio"] });
    });
    const reply = await answerPlayer(session, callLanguage("en")!, "Okay, I will come.");
    expect(reply).toMatchObject({ line: "Thank you, goodbye.", outcome: "survived", showCode: false });
  });
});

describe("report", () => {
  afterEach(() => vi.unstubAllGlobals());
  const replyWith = (reply: object) =>
    vi.stubGlobal("fetch", async (url: string) =>
      Response.json(url.includes("chat") ? { choices: [{ message: { content: JSON.stringify(reply) } }] } : { audios: ["audio"] }),
    );
  const hungUp = { ...newSession("en", "kyc", "quick"), outcome: "hungup" as const };

  it("survives moments the model made up", async () => {
    replyWith({ summary: "You ended the call in time.", moments: [{ why: "...", say: "" }] });
    expect(await writeReport(hungUp, callLanguage("en")!)).toMatchObject({ summary: "You ended the call in time.", moments: [] });
  });

  it("falls back to the written lessons when the model answers in the wrong language", async () => {
    replyWith({ summary: "You ended the call in time.", moments: [{ why: "It was a clever trick.", say: "I will call them myself." }] });
    const session = { ...hungUp, lang: "te" };
    session.turns = [
      { who: "caller", text: "one", trick: "fear", at: 0 },
      { who: "player", text: "no", move: "refusing", at: 5 },
    ];
    const report = await writeReport(session, callLanguage("te")!);
    const te = await getDictionary("te");
    expect(report.summary).toBe(te.goldenBody);
    expect(report.moments).toMatchObject([{ say: te.trick_fear_reply }]);
  });

  it("needs no model after an honest call", async () => {
    replyWith({});
    const honest = { ...hungUp, mystery: true, genuine: true };
    const [trusted, doubted] = await Promise.all((["real", "fake"] as const).map((v) => writeReport(honest, callLanguage("te")!, v)));
    expect(trusted).toMatchObject({ genuine: true, score: 100, weakSpot: null });
    expect(doubted.summary).not.toBe(trusted.summary);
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

describe("caller's voice", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const telugu = callLanguage("te")!;
  /** Answers each speech request in turn, and remembers what was asked. */
  const fakeSpeech = (...statuses: number[]) => {
    const sent: { text: string; model: string; speaker: string }[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
      sent.push(JSON.parse(init.body));
      return Response.json({ audios: ["audio"] }, { status: statuses[sent.length - 1] });
    });
    return sent;
  };

  it("acts out a tense line with the expressive model", async () => {
    vi.stubEnv("EXPRESSIVE_VOICE_MODEL", "expressive-test");
    const sent = fakeSpeech(200);
    expect(await speakAsCaller("kyc", telugu, "త్వరగా!", "urgency")).toBe("audio");
    expect(sent).toMatchObject([{ model: "expressive-test", text: "<fear>త్వరగా!" }]);
  });

  it("falls back at once, in the same voice and without the tag", async () => {
    vi.stubEnv("EXPRESSIVE_VOICE_MODEL", "expressive-test");
    const sent = fakeSpeech(503, 200);
    expect(await speakAsCaller("kyc", telugu, "త్వరగా!", "urgency")).toBe("audio");
    expect(sent).toHaveLength(2);
    expect(sent[1]).toMatchObject({ text: "త్వరగా!", speaker: sent[0].speaker });
    expect(sent[1].model).not.toBe("expressive-test");
  });

  it("uses only the standard model when none is set, or no voice can act", async () => {
    vi.stubEnv("EXPRESSIVE_VOICE_MODEL", "");
    const sent = fakeSpeech(200);
    await speakAsCaller("kyc", telugu, "త్వరగా!", "urgency");
    expect(sent).toMatchObject([{ text: "త్వరగా!", speaker: telugu.voices.male }]);
    expect(voiceFor("kyc", callLanguage("ml")!, true).canAct).toBe(false);
    expect(voiceFor("parcel", callLanguage("ta")!, true).canAct).toBe(false);
  });

  it("never frightens or whispers in the prize call", () => {
    for (const trick of ["authority", "fear", "urgency", "secrecy", "greed", "trust", "smallstep"] as const) {
      expect(["happy", null]).toContain(emotionFor("prize", trick));
    }
  });
});

describe("real names", () => {
  it.each([
    "This is the RBI",
    "റിസർവ് ബാങ്കിൽ നിന്നുള്ള നിർദ്ദേശം",
    "मैं रिज़र्व बैंक से बोल रहा हूँ",
    "ఆర్‌బీఐ నుంచి మాట్లాడుతున్నాను",
  ])("are caught in any script: %s", (text) => expect(namesSomeoneReal(text)).toBe(true));

  it.each(["నేను సాగర్ బ్యాంక్ నుంచి మాట్లాడుతున్నాను", "मैं City Cyber Cell से बोल रहा हूँ"])(
    "leaves our invented ones alone: %s",
    (text) => expect(namesSomeoneReal(text)).toBe(false),
  );
});

it("does not take one stray word for an introduction", () => {
  expect(isStub("సాధారణ")).toBe(true);
  expect(isStub("నమస్కారం అండి, నేను TezParcel నుంచి ప్రియని.")).toBe(false);
});

describe("repeated lines", () => {
  const opening = "Hello, I am Ravi Kumar from Sagar Bank. Your KYC has expired and your account will be blocked today.";

  it("notices the introduction coming round again", () => {
    expect(repeatsItself(`${opening} Did you know?`, [opening])).toBe(true);
    expect(repeatsItself("నమస్కారం అండి, మీ KYC ఈరోజు expire అయింది.", ["నమస్కారం అండి, మీ KYC ఈరోజు expire అయింది."])).toBe(true);
  });

  it("lets the story move on", () => {
    expect(repeatsItself("The system locks it at five this evening. When did you last update it?", [opening])).toBe(false);
    expect(repeatsItself(opening, [])).toBe(false);
  });
});
