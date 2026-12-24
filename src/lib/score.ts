import type { Outcome, Session, Trick, Turn } from "./types";

const BASE: Record<Outcome, number> = { spotted: 100, hungup: 90, survived: 75, fell: 35 };
const BELIEVING_COST = 6;
const SHARING_COST = 12;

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

export function scoreCall(session: Session): number {
  const outcome = session.outcome ?? "survived";
  const cost = session.turns.reduce((sum, turn) => {
    if (turn.who !== "player") return sum;
    if (turn.move === "sharing") return sum + SHARING_COST;
    return turn.move === "believing" ? sum + BELIEVING_COST : sum;
  }, 0);
  return Math.max(5, BASE[outcome] - cost);
}

/** The trick that worked most often on the player, sharing counted double. Null if none did. */
export function findWeakSpot(session: Session): Trick | null {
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
