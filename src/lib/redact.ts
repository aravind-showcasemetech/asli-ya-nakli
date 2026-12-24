/**
 * Players are told to use the pretend code only. If someone says a real number anyway, it is
 * removed here, before the words reach the chat model, the session or the screen.
 */
const SEPARATED_DIGITS = /\p{Nd}(?:[\s,.\-–/]*\p{Nd}){3,}/gu;

export const REDACTED = "[••••]";

/** 1930 in any Indian script. Unicode puts each script's digits in order, so the gaps identify it. */
function isHelpline(match: string): boolean {
  const points = [...match].map((c) => c.codePointAt(0) ?? 0);
  const [one] = points;
  return points.length === 4 && points[1] - one === 8 && points[2] - one === 2 && points[3] - one === -1;
}

export function redactNumbers(text: string): { text: string; found: boolean } {
  const cleaned = text.replace(SEPARATED_DIGITS, (match) => (isHelpline(match) ? match : REDACTED));
  return { text: cleaned, found: cleaned !== text };
}
