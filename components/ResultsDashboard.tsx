"use client";

import { motion, type Variants } from "framer-motion";
import ClarityGauge, { clarityBand } from "./ClarityGauge";
import HeatmapView from "./HeatmapView";
import RewriteCard from "./RewriteCard";
import { useScanStore } from "@/store/useScanStore";
import type { Severity } from "@/lib/schemas";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  },
};

const SEVERITY_STYLE: Record<
  Severity,
  { badge: string; label: string; dot: string }
> = {
  high: {
    badge: "border-risk/50 bg-risk/10 text-risk",
    label: "High",
    dot: "bg-risk",
  },
  medium: {
    badge: "border-warn/50 bg-warn/10 text-warn",
    label: "Medium",
    dot: "bg-warn",
  },
  low: {
    badge: "border-accent/40 bg-accent/10 text-accent",
    label: "Low",
    dot: "bg-accent",
  },
};

const SEVERITY_RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

function SectionCard({
  id,
  title,
  count,
  accentClass,
  children,
}: {
  id: string;
  title: string;
  count: number;
  accentClass: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      variants={item}
      aria-labelledby={id}
      className="card flex flex-col p-5"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
        <h3 id={id} className="label-micro flex items-center gap-2">
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${accentClass}`} />
          {title}
        </h3>
        <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] tabular-nums text-slate-400">
          {count}
        </span>
      </div>
      <div className="mt-4 flex-1">{children}</div>
    </motion.section>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-center text-xs italic text-slate-500">
      {children}
    </p>
  );
}

export default function ResultsDashboard() {
  const result = useScanStore((state) => state.result);
  const prompt = useScanStore((state) => state.prompt);
  const heatmap = useScanStore((state) => state.heatmap);
  const finishedAt = useScanStore((state) => state.finishedAt);
  const toggleHeatmap = useScanStore((state) => state.toggleHeatmap);
  const scanAgain = useScanStore((state) => state.scanAgain);

  if (!result) return null;

  const band = clarityBand(result.clarity_score);
  const sortedRisks = [...result.misunderstanding_risks].sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
  );

  const stats = [
    { label: "Ambiguities", value: result.ambiguities.length },
    { label: "Assumptions", value: result.hidden_assumptions.length },
    { label: "Missing constraints", value: result.missing_constraints.length },
    { label: "Risks", value: result.misunderstanding_risks.length },
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* ── Report header ───────────────────────────────────────────── */}
      <motion.div
        variants={item}
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2 className="text-lg font-bold uppercase tracking-[0.22em] text-white">
            Diagnostic Report
          </h2>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
            Scan complete{finishedAt ? ` · ${finishedAt}` : ""} ·{" "}
            {prompt.trim().split(/\s+/).length} words in
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleHeatmap}
            aria-pressed={heatmap}
            className={`btn-ghost ${
              heatmap
                ? "border-warn/60 bg-warn/10 text-warn hover:border-warn hover:text-warn-soft"
                : ""
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path d="M10 2.5c.9 2.2 2.4 3.7 4.6 4.6C12.4 8 10.9 9.5 10 11.7 9.1 9.5 7.6 8 5.4 7.1 7.6 6.2 9.1 4.7 10 2.5Z" />
              <path d="M15.5 12c.5 1.2 1.3 2 2.5 2.5-1.2.5-2 1.3-2.5 2.5-.5-1.2-1.3-2-2.5-2.5 1.2-.5 2-1.3 2.5-2.5ZM4.5 12c.5 1.2 1.3 2 2.5 2.5-1.2.5-2 1.3-2.5 2.5-.5-1.2-1.3-2-2.5-2.5 1.2-.5 2-1.3 2.5-2.5Z" />
            </svg>
            Heatmap {heatmap ? "On" : "Off"}
          </button>
          <button type="button" onClick={scanAgain} className="btn-primary px-5 py-2.5 text-xs">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="h-4 w-4"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
            </svg>
            Scan Again
          </button>
        </div>
      </motion.div>

      {/* ── Score + summary ─────────────────────────────────────────── */}
      <motion.section
        variants={item}
        aria-labelledby="summary-heading"
        className="card flex flex-col items-center gap-7 p-6 md:flex-row md:items-center"
      >
        <ClarityGauge score={result.clarity_score} />
        <div className="w-full flex-1">
          <h3 id="summary-heading" className="label-micro">
            Diagnostic Summary
          </h3>
          <p
            className={`mt-2 text-xl font-bold uppercase tracking-[0.14em] ${band.textClass}`}
          >
            {band.label}
          </p>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-400">
            {band.blurb}
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {stats.map((stat) => (
              <li
                key={stat.label}
                className="rounded-lg border border-white/[0.06] bg-ink-950/60 px-3 py-2.5"
              >
                <p className="text-lg font-bold tabular-nums text-white">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {stat.label}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </motion.section>

      {/* ── Heatmap of the original prompt ──────────────────────────── */}
      <motion.section
        variants={item}
        aria-labelledby="heatmap-heading"
        className="card p-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
          <h3 id="heatmap-heading" className="label-micro">
            Original Specimen {heatmap ? "· Heatmap" : ""}
          </h3>
          {!heatmap && (
            <button
              type="button"
              onClick={toggleHeatmap}
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:text-accent-soft"
            >
              Show heatmap
            </button>
          )}
        </div>
        <div className="mt-4">
          {heatmap ? (
            <HeatmapView
              prompt={prompt}
              ambiguities={result.ambiguities}
              risks={result.misunderstanding_risks}
            />
          ) : (
            <p className="whitespace-pre-wrap break-words rounded-lg border border-white/[0.06] bg-ink-950/70 p-4 font-mono text-sm leading-relaxed text-slate-400">
              {prompt}
            </p>
          )}
        </div>
      </motion.section>

      {/* ── Findings grid ───────────────────────────────────────────── */}
      <div className="grid gap-6 md:grid-cols-2">
        <SectionCard
          id="ambiguities-heading"
          title="Ambiguities"
          count={result.ambiguities.length}
          accentClass="bg-warn"
        >
          {result.ambiguities.length === 0 ? (
            <EmptyNote>No ambiguous phrasing detected in this prompt.</EmptyNote>
          ) : (
            <ul className="space-y-3.5">
              {result.ambiguities.map((ambiguity, i) => (
                <li key={`${ambiguity.text}-${i}`} className="text-sm">
                  <mark className="rounded-sm bg-warn/20 px-1 font-mono text-warn-soft decoration-warn/60 decoration-2 underline underline-offset-4">
                    {ambiguity.text}
                  </mark>
                  <p className="mt-1.5 leading-relaxed text-slate-400">
                    {ambiguity.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          id="risks-heading"
          title="Misunderstanding Risks"
          count={result.misunderstanding_risks.length}
          accentClass="bg-risk"
        >
          {sortedRisks.length === 0 ? (
            <EmptyNote>No misunderstanding risks flagged.</EmptyNote>
          ) : (
            <ul className="space-y-3">
              {sortedRisks.map((risk, i) => {
                const style = SEVERITY_STYLE[risk.severity];
                return (
                  <li
                    key={`${risk.risk}-${i}`}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${style.badge}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                      />
                      {style.label}
                    </span>
                    <span className="leading-relaxed text-slate-300">
                      {risk.risk}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          id="assumptions-heading"
          title="Hidden Assumptions"
          count={result.hidden_assumptions.length}
          accentClass="bg-accent"
        >
          {result.hidden_assumptions.length === 0 ? (
            <EmptyNote>No hidden assumptions detected.</EmptyNote>
          ) : (
            <ul className="space-y-3">
              {result.hidden_assumptions.map((assumption, i) => (
                <li key={`${assumption}-${i}`} className="flex items-start gap-3 text-sm">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-accent"
                  />
                  <span className="leading-relaxed text-slate-300">
                    {assumption}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          id="constraints-heading"
          title="Missing Constraints"
          count={result.missing_constraints.length}
          accentClass="bg-warn"
        >
          {result.missing_constraints.length === 0 ? (
            <EmptyNote>The prompt already states its constraints.</EmptyNote>
          ) : (
            <ul className="space-y-3">
              {result.missing_constraints.map((constraint, i) => (
                <li key={`${constraint}-${i}`} className="flex items-start gap-3 text-sm">
                  <span
                    aria-hidden="true"
                    className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-warn/60 text-[10px] font-bold text-warn"
                  >
                    !
                  </span>
                  <span className="leading-relaxed text-slate-300">
                    {constraint}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* ── Rewrites ────────────────────────────────────────────────── */}
      <motion.section variants={item} aria-labelledby="rewrites-heading">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
          <h3 id="rewrites-heading" className="label-micro">
            Rewritten Prompt Set
          </h3>
          <span className="text-[11px] uppercase tracking-[0.14em] text-slate-600">
            Original intent preserved
          </span>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <RewriteCard
            variant="precise"
            index={1}
            text={result.rewrites.precise}
          />
          <RewriteCard
            variant="creative"
            index={2}
            text={result.rewrites.creative}
          />
          <RewriteCard
            variant="concise"
            index={3}
            text={result.rewrites.concise}
          />
        </div>
      </motion.section>
    </motion.div>
  );
}
