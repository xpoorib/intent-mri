"use client";

import { motion } from "framer-motion";

const RADIUS = 56;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export interface ClarityBand {
  key: "clear" | "fair" | "critical";
  label: string;
  blurb: string;
  /** Tailwind text color class for the score. */
  textClass: string;
  /** Stroke color for the gauge arc. */
  stroke: string;
}

/** Map a 0–100 score onto the diagnostic band palette. */
export function clarityBand(score: number): ClarityBand {
  if (score >= 80) {
    return {
      key: "clear",
      label: "Structurally Sound",
      blurb:
        "Low ambiguity detected. A few missing constraints could still sharpen the model's output.",
      textClass: "text-accent",
      stroke: "#22d3ee",
    };
  }
  if (score >= 55) {
    return {
      key: "fair",
      label: "Usable With Risk",
      blurb:
        "The prompt will likely work, but several phrases invite interpretation drift.",
      textClass: "text-warn",
      stroke: "#fbbf24",
    };
  }
  return {
    key: "critical",
    label: "Materially Ambiguous",
    blurb:
      "Core intent is under-specified. The model will have to guess — and guesses vary.",
    textClass: "text-risk",
    stroke: "#f87171",
  };
}

interface ClarityGaugeProps {
  score: number;
}

/**
 * Circular clarity gauge (0–100) with an animated arc and a
 * screen-reader-friendly text alternative.
 */
export default function ClarityGauge({ score }: ClarityGaugeProps) {
  const band = clarityBand(score);
  const clamped = Math.min(100, Math.max(0, score));
  const offset = CIRCUMFERENCE * (1 - clamped / 100);

  return (
    <div
      role="img"
      aria-label={`Clarity score: ${clamped} out of 100. ${band.label}.`}
      className="flex flex-col items-center gap-2"
    >
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          {/* Track */}
          <circle
            cx="70"
            cy="70"
            r={RADIUS}
            fill="none"
            stroke="#141d28"
            strokeWidth="10"
          />
          {/* Animated arc */}
          <motion.circle
            cx="70"
            cy="70"
            r={RADIUS}
            fill="none"
            stroke={band.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            initial={{ strokeDashoffset: CIRCUMFERENCE }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            style={{ filter: `drop-shadow(0 0 6px ${band.stroke}66)` }}
          />
          {/* Tick marks, every 10 points */}
          {Array.from({ length: 10 }).map((_, i) => {
            const angle = (i / 10) * 2 * Math.PI;
            const inner = RADIUS + 12;
            const outer = RADIUS + 16;
            const cx = 70;
            const cy = 70;
            return (
              <line
                key={i}
                x1={cx + Math.cos(angle) * inner}
                y1={cy + Math.sin(angle) * inner}
                x2={cx + Math.cos(angle) * outer}
                y2={cy + Math.sin(angle) * outer}
                stroke="#1e293b"
                strokeWidth="1.5"
              />
            );
          })}
        </svg>

        {/* Center readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={clamped}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            className={`text-4xl font-bold tabular-nums ${band.textClass}`}
          >
            {clamped}
          </motion.span>
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
            / 100
          </span>
        </div>
      </div>

      <span className="label-micro">Clarity Index</span>
      <span className={`text-xs font-semibold uppercase tracking-[0.16em] ${band.textClass}`}>
        {band.label}
      </span>
    </div>
  );
}
