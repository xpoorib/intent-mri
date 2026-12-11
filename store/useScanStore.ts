import { create } from "zustand";
import { ScanResultSchema, type ScanResult } from "@/lib/schemas";

export type ScanStatus = "idle" | "scanning" | "done" | "error";

/**
 * Minimum time the scan animation stays on screen. Keeps the clinical
 * sweep feeling deliberate even when the API answers instantly
 * (e.g. MOCK_SCAN mode).
 */
const MIN_SCAN_MS = 2600;

interface ScanState {
  /** The prompt currently in the textarea. */
  prompt: string;
  /** UI lifecycle: empty → scanning → done (or error). */
  status: ScanStatus;
  /** Validated diagnostic report, present only when status === "done". */
  result: ScanResult | null;
  /** Friendly error message, present only when status === "error". */
  error: string | null;
  /** Whether the heatmap overlay is enabled on the original prompt. */
  heatmap: boolean;
  /** Local time the last scan finished, for the report header. */
  finishedAt: string | null;

  setPrompt: (value: string) => void;
  toggleHeatmap: () => void;
  /** POST /api/scan, validate the response, and drive the UI lifecycle. */
  scan: () => Promise<void>;
  /** "Scan Again": drop the report and return to the input, keep the prompt. */
  scanAgain: () => void;
}

export const useScanStore = create<ScanState>((set, get) => ({
  prompt: "",
  status: "idle",
  result: null,
  error: null,
  heatmap: false,
  finishedAt: null,

  setPrompt: (value) => {
    // Typing while idle/error clears a stale error banner.
    if (get().status === "error") {
      set({ prompt: value, error: null, status: "idle" });
    } else {
      set({ prompt: value });
    }
  },

  toggleHeatmap: () => set((state) => ({ heatmap: !state.heatmap })),

  scanAgain: () =>
    set({
      status: "idle",
      result: null,
      error: null,
      heatmap: false,
      finishedAt: null,
    }),

  scan: async () => {
    const { prompt, status } = get();
    const trimmed = prompt.trim();
    if (!trimmed || status === "scanning") return;

    set({
      status: "scanning",
      error: null,
      result: null,
      heatmap: false,
      finishedAt: null,
    });

    const startedAt = performance.now();
    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
        cache: "no-store",
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          payload !== null &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof (payload as { error: unknown }).error === "string"
            ? (payload as { error: string }).error
            : `Scan failed (HTTP ${response.status}). Please try again.`;
        throw new Error(message);
      }

      // Never trust the network blindly — re-validate before rendering.
      const parsed = ScanResultSchema.safeParse(payload);
      if (!parsed.success) {
        throw new Error(
          "The server returned an unexpected response shape. Please scan again."
        );
      }

      // Hold the animation for its full clinical duration.
      const elapsed = performance.now() - startedAt;
      if (elapsed < MIN_SCAN_MS) {
        await new Promise((resolve) =>
          setTimeout(resolve, MIN_SCAN_MS - elapsed)
        );
      }

      set({
        result: parsed.data,
        status: "done",
        finishedAt: new Date().toLocaleTimeString(),
      });
    } catch (error) {
      set({
        status: "error",
        error:
          error instanceof Error
            ? error.message
            : "Something went wrong while scanning. Please try again.",
      });
    }
  },
}));
