"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * The clinical scan overlay: a precise horizontal line that sweeps
 * top-to-bottom across the specimen textarea, with a soft cyan trail.
 * Purely decorative — the live phase readout lives in PromptInput.
 */
export default function ScanAnimation() {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg"
    >
      {/* Cold tint over the specimen while scanning. */}
      <div className="absolute inset-0 bg-accent/[0.04]" />

      {reduceMotion ? (
        // Static sweep position for users who prefer reduced motion.
        <div className="absolute inset-x-0 top-1/2 h-px bg-accent shadow-[0_0_10px_2px_rgba(34,211,238,0.7)]" />
      ) : (
        <motion.div
          className="absolute inset-x-0"
          initial={{ top: "0%" }}
          animate={{ top: ["0%", "100%"] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: "linear" }}
        >
          {/* The line itself. */}
          <div className="h-px w-full bg-accent shadow-[0_0_10px_2px_rgba(34,211,238,0.7)]" />
          {/* Trail fading upward behind the sweep. */}
          <div className="absolute inset-x-0 bottom-full h-20 bg-gradient-to-b from-transparent to-accent/25" />
        </motion.div>
      )}

      {/* Margin rails, like registration marks on a scanner bed. */}
      <div className="absolute inset-y-3 left-0 w-px bg-gradient-to-b from-transparent via-accent/50 to-transparent" />
      <div className="absolute inset-y-3 right-0 w-px bg-gradient-to-b from-transparent via-accent/50 to-transparent" />
    </div>
  );
}
