import "server-only";
import type { CallLanguage } from "../languages";
import { redactNumbers } from "../redact";
import { SCENARIO } from "../scenarios";
import type { CallReply, Session } from "../types";
import { isOverTime, nextLine } from "./caller";
import { judge } from "./referee";
import { speak } from "./sarvam";
import { seal } from "./session";

const secondsIn = (session: Session) => Math.round((Date.now() - session.startedAt) / 1000);

/** The caller's next line, written and spoken, added to the session. */
async function callerSpeaks(session: Session, language: CallLanguage) {
  const line = await nextLine(session, language);
  const speaker = language.voices[SCENARIO[session.scenario].voice];
  // A call with captions but no voice is better than a dropped one.
  const audio = await speak(line.say, language.code, speaker, 1.05).catch(() => null);
  return { line, audio };
}

export async function openCall(session: Session, language: CallLanguage): Promise<CallReply> {
  const { line, audio } = await callerSpeaks(session, language);
  session.turns.push({ who: "caller", text: line.say, trick: line.trick, at: 0 });
  return { token: seal(session), heard: null, line: line.say, audio, outcome: null, asking: false };
}

export async function answerPlayer(session: Session, language: CallLanguage, said: string): Promise<CallReply> {
  const { text, found } = redactNumbers(said.slice(0, 600));
  const at = secondsIn(session);
  const withReply: Session = { ...session, turns: [...session.turns, { who: "player", text, move: "neutral", at }] };

  if (isOverTime(session)) {
    const ruling = await judge(session, text, found);
    withReply.turns[withReply.turns.length - 1] = { who: "player", text, move: ruling.move, at };
    withReply.outcome = ruling.outcome ?? "survived";
    return { token: seal(withReply), heard: text, line: "", audio: null, outcome: withReply.outcome, asking: false };
  }

  // The referee and the caller work at the same time; if the call is over, the line is dropped.
  const speaking = callerSpeaks(withReply, language);
  speaking.catch(() => undefined);
  const ruling = await judge(session, text, found);
  withReply.turns[withReply.turns.length - 1] = { who: "player", text, move: ruling.move, at };
  if (ruling.outcome) {
    withReply.outcome = ruling.outcome;
    return { token: seal(withReply), heard: text, line: "", audio: null, outcome: ruling.outcome, asking: false };
  }
  const { line, audio } = await speaking;
  withReply.turns.push({ who: "caller", text: line.say, trick: line.trick, at: secondsIn(session) });
  return {
    token: seal(withReply),
    heard: text,
    line: line.say,
    audio,
    outcome: null,
    asking: line.stage === "ask",
  };
}

/** Goes back to just before the player's reply at `turn`, to try that moment again. */
export function rewind(session: Session, turn: number): Session | null {
  if (session.turns[turn]?.who !== "player" || session.turns[turn - 1]?.who !== "caller") return null;
  return {
    ...session,
    length: "moment",
    startedAt: Date.now(),
    turns: session.turns.slice(0, turn).map((t) => ({ ...t, at: 0 })),
    outcome: null,
  };
}
