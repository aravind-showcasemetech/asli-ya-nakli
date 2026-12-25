import type { ScenarioId, TwoSidedId } from "./types";

/**
 * Briefs for the caller. Every person and organisation here is invented; keep it that way.
 * What the player reads about a scenario lives in src/i18n.
 */
export type Scenario = {
  id: ScenarioId;
  callerName: string;
  voice: "male" | "female";
  org: string;
  story: string;
  /** What the caller is after. `code` shows a pretend SMS on the player's screen. */
  wants: "code" | "money";
  ask: string;
  /** Extra restraint for a scenario children are likely to pick. */
  gentle?: boolean;
};

export const SCENARIO: Record<ScenarioId, Scenario> = {
  kyc: {
    id: "kyc",
    callerName: "Ravi Kumar",
    voice: "male",
    org: "Sagar Bank",
    story: "The player's KYC has expired and the account will be blocked today unless it is updated on this call.",
    wants: "code",
    ask: "the 6-digit code that just arrived by SMS",
  },
  police: {
    id: "police",
    callerName: "Inspector Vikram Rathi",
    voice: "male",
    org: "City Cyber Cell",
    story: "A SIM card in the player's name was used in a crime. The player is under 'digital arrest' and must stay on the call and tell nobody.",
    wants: "money",
    ask: "a refundable verification deposit of 24,500 rupees",
  },
  parcel: {
    id: "parcel",
    callerName: "Priya",
    voice: "female",
    org: "TezParcel courier",
    story: "A parcel in the player's name is stuck because of a wrong address and will be returned today.",
    wants: "code",
    ask: "the 6-digit delivery code that just arrived by SMS",
  },
  job: {
    id: "job",
    callerName: "Neha",
    voice: "female",
    org: "BrightPath Careers",
    story: "The player is selected for an easy work-from-home job paying 45,000 rupees a month. Only two seats are left.",
    wants: "money",
    ask: "a refundable registration fee of 1,999 rupees",
  },
  prize: {
    id: "prize",
    callerName: "Sameer",
    voice: "male",
    org: "GameZone Rewards",
    story: "The player won free diamonds and a new phone in a mobile game lucky draw. It expires in ten minutes.",
    wants: "code",
    ask: "the 6-digit claim code that just arrived by SMS",
    gentle: true,
  },
};

/** The honest version of a call, from the same invented person. It never needs anything from the player. */
export const GENUINE_STORY: Record<TwoSidedId, string> = {
  kyc: "The player's KYC is due for renewal in three months. They can bring their documents to any branch, on any working day before then. Nothing needs to be done on this call.",
  parcel: "A parcel for the player, already paid for, will be delivered tomorrow between four and six in the evening. If nobody is home, the driver will simply try again the next day.",
  job: "The player applied for an office assistant job and is invited to an interview next Tuesday at eleven in the morning, at the office. They can pick another day if that does not suit them.",
};

/** Who the caller says they are, for the screen. */
export const callerOf = ({ scenario }: { scenario: ScenarioId }) => ({
  name: SCENARIO[scenario].callerName,
  org: SCENARIO[scenario].org,
});
