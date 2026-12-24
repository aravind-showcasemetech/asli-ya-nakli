export const TRICKS = ["authority", "fear", "urgency", "secrecy", "greed", "trust", "smallstep"] as const;
export type Trick = (typeof TRICKS)[number];

export const SCENARIOS = ["kyc", "police", "parcel", "job", "prize"] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const LENGTHS = { quick: 60, full: 180, moment: 60 } as const;
export type CallLength = keyof typeof LENGTHS;

/** What the player did in one reply, as judged by the referee. */
export const MOVES = ["neutral", "asking", "believing", "refusing", "sharing"] as const;
export type Move = (typeof MOVES)[number];

/**
 * fell: gave the code or agreed to pay. spotted: called it out.
 * hungup: ended the call. survived: time ran out with nothing given away.
 */
export type Outcome = "fell" | "spotted" | "hungup" | "survived";

export type Turn =
  | { who: "caller"; text: string; trick: Trick; at: number }
  | { who: "player"; text: string; move: Move; at: number };

export type Session = {
  id: string;
  lang: string;
  scenario: ScenarioId;
  length: CallLength;
  startedAt: number;
  /** The pretend code shown on the player's screen. Never a real one. */
  code: string;
  turns: Turn[];
  outcome: Outcome | null;
};

export type CallReply = {
  token: string;
  heard: string | null;
  line: string;
  /** Base64 MP3, or null when speech failed and the line is shown as text only. */
  audio: string | null;
  outcome: Outcome | null;
  /** True once the caller starts asking for the code or the money. */
  asking: boolean;
};

export type Moment = {
  /** Index of the player's reply in the session's turns. */
  turn: number;
  at: number;
  quote: string;
  good: boolean;
  trick: Trick;
  why: string;
  say: string;
};

export type Report = {
  outcome: Outcome;
  score: number;
  weakSpot: Trick | null;
  summary: string;
  summaryAudio: string | null;
  moments: Moment[];
};
