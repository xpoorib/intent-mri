import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./store/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#04070a",
          900: "#070b11",
          850: "#0a0f16",
          800: "#0e141d",
          700: "#141d28",
        },
        accent: {
          DEFAULT: "#22d3ee",
          soft: "#67e8f9",
          dim: "#0e7490",
        },
        risk: {
          DEFAULT: "#f87171",
          soft: "#fca5a5",
        },
        warn: {
          DEFAULT: "#fbbf24",
          soft: "#fde68a",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "Liberation Mono",
          "monospace",
        ],
      },
      boxShadow: {
        "glow-cyan": "0 0 24px -6px rgba(34, 211, 238, 0.45)",
        "glow-red": "0 0 24px -6px rgba(248, 113, 113, 0.4)",
      },
    },
  },
  plugins: [],
};

export default config;
