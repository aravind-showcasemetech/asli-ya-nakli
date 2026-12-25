import type { Outcome, Session, Trick, Turn, Verdict } from "./types";

const BASE: Record<Outcome, number> = { spotted: 100, hungup: 90, survived: 75, fell: 35 };
const BELIEVING_COST = 6;
const SHARING_COST = 12;
/** Doubting an honest caller costs little: checking first is always safe. */
const DOUBTED_HONEST_CALL = 70;
/** Believing a scammer to the end is a near miss, even if nothing was given away. */
const BELIEVED_SCAM_LIMIT = 45;

type PlayerTurn = Extract<Turn, { who: "player" }>;

const isSlip = (turn: PlayerTurn) => turn.move === "believing" || turn.move === "sharing";

/** The trick the caller had just used before turn `index`. */
export function trickBefore(turns: Turn[], index: number): Trick {
  for (let i = index - 1; i >= 0; i--) {
    const turn = turns[i];
    if (turn.who === "caller") return turn.trick;
  }
  return "trust";
}

export function scoreCall(session: Session, verdict: Verdict | null = null): number {
  if (session.genuine) return verdict === "fake" ? DOUBTED_HONEST_CALL : 100;
  const outcome = session.outcome ?? "survived";
  const cost = session.turns.reduce((sum, turn) => {
    if (turn.who !== "player") return sum;
    if (turn.move === "sharing") return sum + SHARING_COST;
    return turn.move === "believing" ? sum + BELIEVING_COST : sum;
  }, 0);
  const score = Math.max(5, BASE[outcome] - cost);
  return verdict === "real" ? Math.min(score, BELIEVED_SCAM_LIMIT) : score;
}

/** The trick that worked most often on the player, sharing counted double. Null if none did. */
export function findWeakSpot(session: Session): Trick | null {
  if (session.genuine) return null;
  const weight = new Map<Trick, number>();
  session.turns.forEach((turn, index) => {
    if (turn.who !== "player" || !isSlip(turn)) return;
    const trick = trickBefore(session.turns, index);
    weight.set(trick, (weight.get(trick) ?? 0) + (turn.move === "sharing" ? 2 : 1));
  });
  let best: Trick | null = null;
  for (const [trick, value] of weight) {
    if (best === null || value > (weight.get(best) ?? 0)) best = trick;
  }
  return best;
}

/** Which replies to coach: the worst slips, or the best refusal when there were no slips. */
export function pickMoments(session: Session, max = 3): number[] {
  if (session.genuine) return [];
  const player = session.turns.flatMap((turn, index) => (turn.who === "player" ? [{ turn, index }] : []));
  const slips = player.filter(({ turn }) => isSlip(turn));
  if (slips.length > 0) {
    return slips
      .sort((a, b) => Number(b.turn.move === "sharing") - Number(a.turn.move === "sharing") || a.index - b.index)
      .slice(0, max)
      .map(({ index }) => index)
      .sort((a, b) => a - b);
  }
  const refusal = player.findLast(({ turn }) => turn.move === "refusing");
  return refusal ? [refusal.index] : [];
}
