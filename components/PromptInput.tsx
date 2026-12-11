"use client";

import { useEffect, useState } from "react";
import { useScanStore } from "@/store/useScanStore";
import ScanAnimation from "./ScanAnimation";

const SCAN_STEPS = [
  "Tokenizing input",
  "Detecting ambiguous phrasing",
  "Inferring hidden assumptions",
  "Checking missing constraints",
  "Ranking misunderstanding risks",
  "Composing rewrites",
] as const;

const MAX_CHARS = 12_000;

export default function PromptInput() {
  const prompt = useScanStore((state) => state.prompt);
  const status = useScanStore((state) => state.status);
  const setPrompt = useScanStore((state) => state.setPrompt);
  const scan = useScanStore((state) => state.scan);

  const isScanning = status === "scanning";
  const canScan = prompt.trim().length > 0 && !isScanning;

  // Cycle the clinical phase readout while a scan is running.
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!isScanning) {
      setStep(0);
      return;
    }
    const id = window.setInterval(() => {
      setStep((current) => (current + 1) % SCAN_STEPS.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [isScanning]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Ctrl/Cmd + Enter submits from the keyboard.
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      if (canScan) void scan();
    }
  }

  return (
    <section aria-labelledby="input-heading" className="card relative overflow-hidden p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="input-heading" className="label-micro">
          Specimen Input
        </h2>
        <p className="font-mono text-[11px] tabular-nums text-slate-600">
          {prompt.length} / {MAX_CHARS.toLocaleString()} chars
        </p>
      </div>

      <div className="relative mt-3">
        <label htmlFor="prompt-input" className="sr-only">
          Prompt to analyze
        </label>
        <textarea
          id="prompt-input"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value.slice(0, MAX_CHARS))}
          onKeyDown={handleKeyDown}
          readOnly={isScanning}
          spellCheck={false}
          rows={9}
          placeholder={
            "Paste the prompt you're about to send to a model…\n\nExample: Write a good blog post about our product for users. Make it modern and engaging, and include some examples. ASAP."
          }
          aria-describedby="prompt-hint"
          className="min-h-[220px] w-full resize-y rounded-lg border border-white/10 bg-ink-950/80 p-4 font-mono text-sm leading-relaxed text-slate-200 caret-accent transition-colors duration-150 placeholder:text-slate-600 hover:border-white/20 focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/50 md:min-h-[260px]"
        />

        {/* Scan overlay: horizontal line sweeping across the specimen. */}
        {isScanning && <ScanAnimation />}
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-h-[1.25rem]" aria-live="polite">
          {isScanning ? (
            <p className="flex items-center gap-2 font-mono text-xs text-accent">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-accent"
              />
              SCAN PHASE — {SCAN_STEPS[step]}…
            </p>
          ) : (
            <p id="prompt-hint" className="text-xs text-slate-500">
              Ctrl / ⌘ + Enter to scan. Nothing is stored.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void scan()}
          disabled={!canScan}
          className="btn-primary w-full sm:w-auto"
          aria-busy={isScanning}
        >
          {isScanning ? (
            <>
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-950/30 border-t-ink-950"
              />
              Scanning…
            </>
          ) : (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="h-4 w-4"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              Scan Intent
            </>
          )}
        </button>
      </div>
    </section>
  );
}
