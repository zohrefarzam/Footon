/**
 * Prediction types a player can set on a match before kickoff. Each one is a
 * single pick from a short list of options; the stake and payout rules live in
 * `economy.ts` (`PREDICTION_MIN_STAKE`, `payout()`).
 */
import { faDigits } from "./format";

export const PREDICTION_TYPES = ["score", "result", "goals", "corners", "yellows", "red", "penalty"] as const;
export type PredictionType = (typeof PREDICTION_TYPES)[number];

export type Prediction = {
  id: string;
  type: PredictionType;
  /** The chosen option's value (see `predictionOptions`). Empty = not picked yet. */
  pick: string;
  /** Coins on this prediction. */
  stake: number;
  /** The server's figure for what it wins, when it sent one (else `payout()`). */
  win?: number;
  /** Set once it has resolved. */
  result?: "right" | "wrong";
  /** Backend challenge picks: the multiplier the pick was saved at, and the points it scored once settled. */
  multiplier?: number;
  points?: number;
};

export const PREDICTION_LABELS: Record<PredictionType, string> = {
  score: "نتیجهٔ دقیق",
  result: "برد / مساوی",
  goals: "گل‌ها",
  corners: "کرنرها",
  yellows: "کارت زرد",
  red: "کارت قرمز",
  penalty: "پنالتی",
};

/** Most goals one side can be called for in a correct-score pick. */
export const SCORE_MAX = 9;

/** "2-1" ⇄ [2, 1]. Correct-score picks are stored as `home-away`. */
export const scorePick = (home: number, away: number) => `${home}-${away}`;
export function parseScore(pick: string): [number, number] | undefined {
  const m = /^(\d)-(\d)$/.exec(pick);
  return m ? [Number(m[1]), Number(m[2])] : undefined;
}

/**
 * The options for one type. Result reads the team names. Correct score has no
 * fixed list: it is picked with the score stepper (`scorePick`).
 */
export function predictionOptions(type: PredictionType, home: string, away: string): { value: string; label: string }[] {
  switch (type) {
    case "score":
      return [];
    case "result":
      return [
        { value: "1", label: home },
        { value: "X", label: "مساوی" },
        { value: "2", label: away },
      ];
    case "goals":
      return ["Under 2.5", "Over 2.5", "Over 3.5"].map((v) => ({ value: v, label: lineLabel(v) }));
    case "corners":
      return ["Under 9.5", "Over 9.5", "Over 11.5"].map((v) => ({ value: v, label: lineLabel(v) }));
    case "yellows":
      return ["Under 3.5", "Over 3.5", "Over 5.5"].map((v) => ({ value: v, label: lineLabel(v) }));
    case "red":
    case "penalty":
      return [
        { value: "Yes", label: "بله" },
        { value: "No", label: "نه" },
      ];
  }
}

/** The label for any pick the server offers, including lines missing from the fixed lists above. */
export const pickLabel = (type: PredictionType, value: string, home: string, away: string) =>
  predictionOptions(type, home, away).find((o) => o.value === value)?.label ?? (/^(Over|Under) \d+(\.\d+)?$/.test(value) ? lineLabel(value) : value);

/** Stored picks stay `"Over 2.5"`; the label reads `"بیشتر از ۲٫۵"`. */
function lineLabel(v: string) {
  const [side, line] = v.split(" ");
  return `${side === "Under" ? "کمتر از" : "بیشتر از"} ${faDigits(line.replace(".", "٫"))}`;
}

/** "برد آرسنال", "گل‌ها: بیشتر از ۲٫۵", "کارت قرمز: بله": one line for a locked prediction. */
export function predictionSummary(p: Pick<Prediction, "type" | "pick">, home: string, away: string): string {
  if (p.type === "score") {
    const sc = parseScore(p.pick);
    return sc ? `${home} ${faDigits(sc[0])}–${faDigits(sc[1])} ${away}` : PREDICTION_LABELS.score;
  }
  if (!p.pick) return PREDICTION_LABELS[p.type];
  const label = pickLabel(p.type, p.pick, home, away);
  switch (p.type) {
    case "result":
      return p.pick === "X" ? "مساوی" : `برد ${label}`;
    default:
      return `${PREDICTION_LABELS[p.type]}: ${label}`;
  }
}
