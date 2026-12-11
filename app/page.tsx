"use client";

import { MotionConfig } from "framer-motion";
import PromptInput from "@/components/PromptInput";
import ResultsDashboard from "@/components/ResultsDashboard";
import { useScanStore, type ScanStatus } from "@/store/useScanStore";

const STATUS_META: Record<
  ScanStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  idle: {
    label: "Ready",
    dotClass: "bg-slate-500",
    textClass: "text-slate-400",
  },
  scanning: {
    label: "Scanning",
    dotClass: "bg-accent animate-pulse",
    textClass: "text-accent",
  },
  done: {
    label: "Complete",
    dotClass: "bg-accent",
    textClass: "text-accent",
  },
  error: {
    label: "Fault",
    dotClass: "bg-risk",
    textClass: "text-risk",
  },
};

function LogoMark() {
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-accent/40 bg-accent/10 text-accent shadow-glow-cyan"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6"
      >
        <path d="M2 12h3.5l2-5.5L11 18l2.2-6H16" />
        <path d="M16 12h6" opacity="0.55" />
      </svg>
    </span>
  );
}

export default function Home() {
  const status = useScanStore((state) => state.status);
  const error = useScanStore((state) => state.error);
  const meta = STATUS_META[status];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col">
        {/* ── Console header ─────────────────────────────────────────── */}
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/85 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 md:px-6">
            <div className="flex items-center gap-3">
              <LogoMark />
              <div className="leading-tight">
                <h1 className="text-sm font-bold uppercase tracking-[0.3em] text-white md:text-base">
                  Intent&nbsp;MRI
                </h1>
                <p className="label-micro mt-0.5 hidden sm:block">
                  Prompt Diagnostics Console
                </p>
              </div>
            </div>
            <div
              className="flex items-center gap-2 rounded-full border border-white/10 bg-ink-850 px-3 py-1.5"
              role="status"
              aria-live="polite"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${meta.dotClass}`}
              />
              <span
                className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${meta.textClass}`}
              >
                {meta.label}
              </span>
            </div>
          </div>
        </header>

        {/* ── Main console ───────────────────────────────────────────── */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-8 md:px-6 md:pt-12">
          {status === "done" ? (
            <ResultsDashboard />
          ) : (
            <div className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-xl border border-risk/40 bg-risk/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 text-risk"
                      aria-label="Error"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-5 w-5"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-11.25a.75.75 0 0 0-1.5 0v.5a.75.75 0 0 0 1.5 0v-.5ZM10 9a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 9Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                    <p className="text-sm leading-relaxed text-risk-soft">
                      {error}
                    </p>
                  </div>
                  <button type="button" onClick={() => useScanStore.getState().scan()} className="btn-ghost shrink-0 border-risk/40 text-risk hover:border-risk hover:text-risk-soft">
                    Retry scan
                  </button>
                </div>
              )}
              <PromptInput />
            </div>
          )}
        </main>

        {/* ── Footer ─────────────────────────────────────────────────── */}
        <footer className="border-t border-white/[0.06] py-5">
          <p className="mx-auto max-w-5xl px-4 text-center text-[11px] uppercase tracking-[0.18em] text-slate-600 md:px-6">
            Intent MRI · prompts are analyzed through /api/scan · nothing is
            stored
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
