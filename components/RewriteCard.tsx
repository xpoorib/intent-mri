"use client";

import { useEffect, useRef, useState } from "react";

export type RewriteVariant = "precise" | "creative" | "concise";

interface RewriteCardProps {
  variant: RewriteVariant;
  index: number;
  text: string;
}

const VARIANT_META: Record<
  RewriteVariant,
  { title: string; blurb: string; tagClass: string }
> = {
  precise: {
    title: "Precise",
    blurb: "Zero ambiguity · explicit constraints",
    tagClass: "border-accent/40 bg-accent/10 text-accent",
  },
  creative: {
    title: "Creative",
    blurb: "Same intent · unexpected angle",
    tagClass: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  },
  concise: {
    title: "Concise",
    blurb: "Filler stripped · intent intact",
    tagClass: "border-white/15 bg-white/[0.06] text-slate-300",
  },
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path (e.g. permission denied).
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function RewriteCard({ variant, index, text }: RewriteCardProps) {
  const meta = VARIANT_META[variant];
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    const ok = await copyText(text);
    setCopied(ok);
    setFailed(!ok);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      setFailed(false);
    }, 1800);
  }

  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

  return (
    <article className="card flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="font-mono text-xs text-slate-600"
          >
            {String(index).padStart(2, "0")}
          </span>
          <div>
            <h3
              className={`inline-block rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] ${meta.tagClass}`}
            >
              {meta.title}
            </h3>
            <p className="mt-1.5 text-[11px] text-slate-500">{meta.blurb}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={`Copy ${meta.title.toLowerCase()} rewrite to clipboard`}
          className={`btn-ghost px-3 py-2 ${
            copied
              ? "border-accent/60 text-accent"
              : failed
                ? "border-risk/60 text-risk"
                : ""
          }`}
        >
          {copied ? (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path
                  fillRule="evenodd"
                  d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
                  clipRule="evenodd"
                />
              </svg>
              Copied
            </>
          ) : failed ? (
            "Press Ctrl+C"
          ) : (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                className="h-4 w-4"
              >
                <rect x="7" y="7" width="9" height="9" rx="1.5" />
                <path d="M13 4.5H5.5A1.5 1.5 0 0 0 4 6v7.5" />
              </svg>
              Copy
            </>
          )}
        </button>
      </div>

      <p className="mt-4 flex-1 whitespace-pre-wrap break-words rounded-lg border border-white/[0.05] bg-ink-950/60 p-3.5 text-sm leading-relaxed text-slate-300">
        {text}
      </p>

      <div className="mt-3 flex items-center justify-between">
        <span className="font-mono text-[11px] tabular-nums text-slate-600">
          {wordCount} words
        </span>
        <span aria-live="polite" className="text-[11px] text-accent">
          {copied ? "Copied to clipboard" : ""}
        </span>
      </div>
    </article>
  );
}
