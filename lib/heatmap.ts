import type { Ambiguity, MisunderstandingRisk } from "./schemas";

/**
 * Builds the highlight ranges used by the heatmap view.
 *
 * Every ambiguity quotes an exact phrase from the prompt (enforced by the
 * system prompt and re-checked by Zod), so we locate each quote in the
 * original text and colour it:
 *   - "high" (red)    when a high-severity misunderstanding risk mentions it
 *   - "medium" (amber) otherwise
 * Overlapping ranges are merged, with high severity winning.
 */

export interface HeatRange {
  start: number;
  end: number;
  severity: "high" | "medium";
  /** Reason attached to the ambiguity that produced this range. */
  reason: string;
}

export function buildHeatRanges(
  prompt: string,
  ambiguities: Ambiguity[],
  risks: MisunderstandingRisk[]
): HeatRange[] {
  const lower = prompt.toLowerCase();
  const highRiskPhrases = risks
    .filter((r) => r.severity === "high")
    .map((r) => r.risk.toLowerCase());

  const ranges: HeatRange[] = [];

  for (const ambiguity of ambiguities) {
    const needle = ambiguity.text.trim().toLowerCase();
    if (!needle) continue;

    const tiedToHighRisk = highRiskPhrases.some((phrase) =>
      phrase.includes(needle)
    );
    const severity: "high" | "medium" = tiedToHighRisk ? "high" : "medium";

    let from = 0;
    let index = lower.indexOf(needle, from);
    while (index !== -1) {
      const end = index + needle.length;
      ranges.push({ start: index, end, severity, reason: ambiguity.reason });
      from = end;
      if (ranges.length > 500) break; // safety guard for pathological input
      index = lower.indexOf(needle, from);
    }
  }

  ranges.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return a.severity === "high" ? -1 : 1;
  });

  const merged: HeatRange[] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start < last.end) {
      last.end = Math.max(last.end, range.end);
      if (range.severity === "high") last.severity = "high";
    } else {
      merged.push({ ...range });
    }
  }

  return merged;
}
