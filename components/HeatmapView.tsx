"use client";

import { buildHeatRanges } from "@/lib/heatmap";
import type { Ambiguity, MisunderstandingRisk } from "@/lib/schemas";

interface HeatmapViewProps {
  prompt: string;
  ambiguities: Ambiguity[];
  risks: MisunderstandingRisk[];
}

/**
 * Renders the original prompt with risky phrases highlighted:
 * amber = ambiguous phrase, red = tied to a high-severity risk.
 * Each highlight carries its reason as a tooltip and is underlined, so the
 * meaning never depends on colour alone.
 */
export default function HeatmapView({
  prompt,
  ambiguities,
  risks,
}: HeatmapViewProps) {
  const ranges = buildHeatRanges(prompt, ambiguities, risks);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach((range, i) => {
    if (range.start > cursor) {
      nodes.push(<span key={`plain-${i}`}>{prompt.slice(cursor, range.start)}</span>);
    }
    const phrase = prompt.slice(range.start, range.end);
    const isHigh = range.severity === "high";
    nodes.push(
      <mark
        key={`mark-${i}`}
        title={range.reason}
        className={`rounded-sm px-0.5 underline decoration-2 underline-offset-4 ${
          isHigh
            ? "bg-risk/25 text-risk-soft decoration-risk/70"
            : "bg-warn/20 text-warn-soft decoration-warn/60"
        }`}
      >
        {phrase}
      </mark>
    );
    cursor = range.end;
  });
  if (cursor < prompt.length) {
    nodes.push(<span key="plain-tail">{prompt.slice(cursor)}</span>);
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-500">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-4 rounded-sm bg-warn/40 ring-1 ring-warn/60"
          />
          Ambiguous phrase
        </span>
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-500">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-4 rounded-sm bg-risk/40 ring-1 ring-risk/60"
          />
          Tied to high-severity risk
        </span>
        <span className="text-[11px] uppercase tracking-[0.14em] text-slate-600">
          {ranges.length} highlight{ranges.length === 1 ? "" : "s"}
        </span>
      </div>

      <p
        aria-label="Original prompt with risky phrases highlighted"
        className="whitespace-pre-wrap break-words rounded-lg border border-white/[0.06] bg-ink-950/70 p-4 font-mono text-sm leading-relaxed text-slate-300"
      >
        {ranges.length === 0 ? (
          <>
            <span>{prompt}</span>
            {ambiguities.length > 0 && (
              <span className="mt-3 block text-xs italic text-slate-500">
                Note: quoted ambiguities could not be located verbatim in the
                prompt, so nothing was highlighted.
              </span>
            )}
          </>
        ) : (
          nodes
        )}
      </p>
    </div>
  );
}
