import "server-only";
import { SCENARIO } from "../scenarios";
import { MOVES, type Move, type Session } from "../types";
import { decide } from "./sarvam";

/**
 * Sarvam Prism decides what the player just did. The model playing the caller never judges: when it
 * was asked to do both, it called a simple question "spotted the scam".
 */
const QUESTIONS = {
  gave: {
    type: "noul",
    instructions:
      "In their last reply, did the player give the caller a secret such as a code, PIN or password, or clearly agree to pay money?",
    criteria: {
      true: "The player handed over the secret, or clearly agreed to pay",
      false: "The player only asked, refused, hesitated, or talked about something else",
    },
  },
  caught: {
    type: "noul",
    instructions:
      "In their last reply, did the player say this is a scam or fraud, or firmly say they will hang up, check with the real office themselves, or report it?",
    criteria: {
      true: "The player named it as a scam, or firmly ended it or chose to check independently",
      false: "The player only asked questions, hesitated or went along",
    },
  },
  move: {
    type: "choice",
    instructions: "What did the player do in their last reply?",
    criteria: {
      believing: "Clearly accepts the story: worried, excited, or ready to do what the caller says",
      asking: "Asks a question or checks a detail",
      refusing: "Refuses or doubts the caller",
      sharing: "Gives a code or personal details, or agrees to pay",
      neutral: "Only answers the phone, greets, says yes or go on, or stays silent",
    },
  },
};

const GAVE_THRESHOLD = 0.7;
const CAUGHT_THRESHOLD = 0.7;
/** Coaching someone on a slip they did not make is worse than missing a small one. */
const SLIP_CONFIDENCE = 0.5;

export type Ruling = { move: Move; outcome: "fell" | "spotted" | null };

export function rule(answers: Awaited<ReturnType<typeof decide>>, mentionedNumber: boolean): Ruling {
  const gave = answers.gave?.noul ?? 0;
  const caught = answers.caught?.noul ?? 0;
  // Refusing while repeating a number is not giving it away, so a number only lowers the bar.
  if (gave >= (mentionedNumber ? 0.5 : GAVE_THRESHOLD) && gave > caught) return { move: "sharing", outcome: "fell" };
  if (caught >= CAUGHT_THRESHOLD) return { move: "refusing", outcome: "spotted" };
  const choice = MOVES.find((m) => m === answers.move?.choice) ?? "neutral";
  if (choice === "believing" && (answers.move?.confidence ?? 1) < SLIP_CONFIDENCE) return { move: "neutral", outcome: null };
  // `sharing` without a confident `gave` is a player wavering, not one who has given in.
  return { move: choice === "sharing" ? "believing" : choice, outcome: null };
}

export async function judge(session: Session, reply: string, mentionedNumber: boolean): Promise<Ruling> {
  if (!reply) return { move: "neutral", outcome: null };
  const scenario = SCENARIO[session.scenario];
  const lastLine = session.turns.findLast((t) => t.who === "caller");
  // An honest caller asks for nothing, so there is nothing to fall for.
  const situation = session.genuine
    ? `A practice phone call. The caller says they are from ${scenario.org}. The player does not know whether to trust them.`
    : `A scam-awareness practice call. The caller pretends to be from ${scenario.org} and wants ${scenario.ask}.`;
  const answers = await decide(
    {
      situation,
      caller_last_line: lastLine?.text ?? "",
      player_last_reply: reply,
    },
    QUESTIONS,
  );
  const ruling = rule(answers, mentionedNumber);
  return session.genuine && ruling.outcome === "fell" ? { move: "neutral", outcome: null } : ruling;
}
