# Intent MRI

**A prompt diagnostic tool.** Before you send a prompt to a language model, Intent MRI scans it and reveals hidden ambiguity, unstated assumptions, missing constraints, and conflicting goals — then generates three improved versions: **precise**, **creative**, and **concise**.

The experience is modeled on a futuristic medical scanner for language: you insert a prompt, the tool *scans* it with a clinical sweep animation, and returns a diagnostic report with a clarity gauge, ranked risks, a heatmap of risky phrases, and rewritten prompts ready to copy.

---

## Features

- Large prompt textarea with character counter and `Ctrl/⌘ + Enter` shortcut
- **Scan Intent** button with an animated horizontal scan line and live phase readout
- Results dashboard:
  - **Clarity score 0–100** as an animated circular gauge with diagnostic bands
  - **Ambiguities** — each with the exact offending phrase and a reason
  - **Hidden assumptions** the model would otherwise make
  - **Missing constraints** the model needs to do the job right
  - **Misunderstanding risks** ranked by severity (high → low)
  - **Three rewrites**: Precise, Creative, Concise — each with copy-to-clipboard
- **Heatmap mode** highlighting risky phrases in the original prompt (amber = ambiguous, red = tied to a high-severity risk)
- **Scan Again** resets the report while keeping your prompt for iteration
- Loading, empty, error, and success states throughout
- Fully responsive (desktop + mobile) and keyboard accessible

## Tech Stack

| Layer      | Choice                                            |
| ---------- | ------------------------------------------------- |
| Framework  | Next.js 14 (App Router) + TypeScript              |
| Styling    | Tailwind CSS                                      |
| Animation  | Framer Motion                                     |
| State      | Zustand                                           |
| Validation | Zod (request body **and** model JSON response)    |
| Model API  | OpenAI or OpenRouter (swap with one env var)      |
| Database   | None — the MVP is stateless                       |

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Then edit `.env.local`:

| Variable                 | Required | Description                                                                  |
| ------------------------ | -------- | ---------------------------------------------------------------------------- |
| `LLM_PROVIDER`           | Yes      | `"openai"` or `"openrouter"` — selects which key/base URL/model to use       |
| `OPENAI_API_KEY`         | One of*  | Your OpenAI API key (`sk-…`)                                                 |
| `OPENAI_BASE_URL`        | No       | Defaults to `https://api.openai.com/v1`                                      |
| `OPENROUTER_API_KEY`     | One of*  | Your OpenRouter API key (`sk-or-…`)                                          |
| `OPENROUTER_BASE_URL`    | No       | Defaults to `https://openrouter.ai/api/v1`                                   |
| `LLM_MODEL`              | No       | Defaults to `gpt-4o-mini` (openai) / `openai/gpt-4o-mini` (openrouter)        |
| `MOCK_SCAN`              | No       | `"true"` runs a deterministic local analyzer — no API key or network needed  |

\* Whichever key matches `LLM_PROVIDER`.

**Keys stay on the server.** The browser only ever calls `POST /api/scan` on the same origin; the API key is read from `process.env` inside a Route Handler and never leaves it.

### 3. Run locally

```bash
# development
npm run dev

# production
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000).

**No API key yet?** Set `MOCK_SCAN=true` in `.env.local` and restart — the full UI runs against a built-in heuristic analyzer, perfect for developing and testing the interface.

---

## Swapping OpenAI for OpenRouter

OpenRouter speaks the same `/chat/completions` API shape, so the swap is configuration-only:

1. Get a key at [openrouter.ai/keys](https://openrouter.ai/keys).
2. In `.env.local`:

```env
LLM_PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-v1-...
LLM_MODEL=openai/gpt-4o-mini        # any model OpenRouter lists, e.g. anthropic/claude-3.5-haiku
```

3. Restart the dev server.

That's it. `lib/llm.ts` reads `LLM_PROVIDER` and resolves the base URL and key accordingly:

- `openai` → `OPENAI_API_KEY` + `OPENAI_BASE_URL`
- `openrouter` → `OPENROUTER_API_KEY` + `OPENROUTER_BASE_URL`

Model ids are namespaced on OpenRouter (`provider/model`), while OpenAI uses bare ids (`gpt-4o-mini`) — set `LLM_MODEL` to match your provider. Nothing else in the codebase changes.

---

## How It Works — Code Walkthrough

1. **`app/page.tsx`** — the console shell. It reads the lifecycle status from Zustand and renders one of two views: the input console (`idle` / `scanning` / `error`) or the results dashboard (`done`). A sticky header shows a live READY / SCANNING / COMPLETE / FAULT status pill, and an `error` state renders a `role="alert"` banner with a retry action.

2. **`store/useScanStore.ts`** — the single source of truth: `prompt`, `status`, `result`, `error`, `heatmap`, `finishedAt`, plus actions. `scan()` trims the prompt, POSTs to `/api/scan`, **re-validates the response with Zod on the client** before rendering, and enforces a minimum on-screen duration (`MIN_SCAN_MS`) so the scan animation always reads as a deliberate sweep, even when the API answers instantly.

3. **`components/PromptInput.tsx`** — the specimen textarea: label, character counter, `Ctrl/⌘+Enter` submit, disabled/empty states, and a live "SCAN PHASE" readout that cycles through the six diagnostic phases while `ScanAnimation` overlays the textarea.

4. **`components/ScanAnimation.tsx`** — the clinical sweep: a glowing horizontal cyan line moving top→bottom with a fading trail and registration rails. Purely decorative (`aria-hidden`), and it degrades to a static line under `prefers-reduced-motion`.

5. **`app/api/scan/route.ts`** — the only endpoint. It (a) parses the body, catching malformed JSON as a 400; (b) validates `{ prompt }` with `ScanRequestSchema`; (c) calls `analyzePrompt()`; (d) maps `ScanError`s to proper status codes (400 / 500 / 502 / 504) with friendly messages, and anything unexpected to a generic 500 without leaking internals.

6. **`lib/llm.ts`** — the model client. It embeds the **exact system prompt** from the spec, resolves provider config from env vars, calls `/chat/completions` with a 60 s timeout, extracts the JSON object from the reply (tolerating code fences and stray prose), and validates it against `ScanResultSchema`. If validation fails, it **retries once** with a stricter instruction that echoes the failed reply back to the model. If the retry also fails, it returns a 502 with a clear message. Friendly errors cover 401 (bad key), 404 (bad model id), 429 (rate limit), timeouts, and network failures.

7. **`lib/mock.ts`** — the `MOCK_SCAN=true` analyzer. It runs the same pipeline with heuristics: a dictionary of vague terms (`best`, `somehow`, `professional`, `soon`, …) produces real quoted ambiguities with severities; regex gap-analysis detects missing audience/format/length/success-criteria; the clarity score is computed from the findings; and all three rewrites are composed from the original prompt. Everything it returns passes the same Zod schema as a real model reply.

8. **`lib/schemas.ts`** — the single contract. `ScanRequestSchema` validates the request; `ScanResultSchema` validates the model's JSON (integer score 0–100, non-empty strings, `severity ∈ {low, medium, high}`, all three rewrites). Shared types (`ScanResult`, `Ambiguity`, `MisunderstandingRisk`, `Severity`) flow from Zod inference — no hand-written duplicates.

9. **`components/ResultsDashboard.tsx`** — the report. Cards fade in with staggered Framer Motion variants. It sorts risks high→low, renders severity badges, handles every empty list with an explicit "none detected" note, and hosts the heatmap toggle and **Scan Again** button.

10. **`components/ClarityGauge.tsx`** — an SVG circular gauge: animated `strokeDashoffset` arc, 10-point tick marks, band color (cyan ≥ 80, amber ≥ 55, red below), and `role="img"` with a full aria-label.

11. **`components/HeatmapView.tsx` + `lib/heatmap.ts`** — locates each quoted ambiguity inside the original prompt (case-insensitive, all occurrences), colours it amber — or red when a **high-severity** risk mentions the same phrase — merges overlaps (red wins), and renders `<mark>` elements with tooltips carrying the ambiguity's reason, underline so meaning never depends on colour alone.

12. **`components/RewriteCard.tsx`** — one card per rewrite with index, variant tag, word count, and a copy button using `navigator.clipboard` with a `document.execCommand` fallback and an `aria-live` confirmation.

---

## API Reference

### `POST /api/scan`

```jsonc
// Request
{ "prompt": "Write a good blog post about our product for users." }
```

| Status | Meaning                                                          |
| ------ | ---------------------------------------------------------------- |
| `200`  | Validated `ScanResult` JSON (see shape below)                     |
| `400`  | Malformed JSON body, empty prompt, or > 12,000 characters         |
| `500`  | Server misconfiguration (missing key, unsupported `LLM_PROVIDER`) |
| `502`  | Upstream provider error, or malformed model JSON after one retry  |
| `504`  | Upstream request timed out (60 s)                                 |

```jsonc
// 200 response body (also the client-side Zod contract)
{
  "clarity_score": 62,
  "ambiguities": [{ "text": "good", "reason": "\"good\" has no measurable definition…" }],
  "hidden_assumptions": ["Assumes a default tone of voice…"],
  "missing_constraints": ["No required output format is specified."],
  "misunderstanding_risks": [{ "risk": "…", "severity": "high" }],
  "rewrites": { "precise": "…", "creative": "…", "concise": "…" }
}
```

Error bodies are `{ "error": "<friendly message>" }`.

---

## Manual Test Checklist

**1. Input & empty state**
- Load `/` → header pill reads **READY**, textarea is empty, *Scan Intent* is disabled.
- Type a prompt → button enables, counter updates (`n / 12,000 chars`).
- Press *Scan Intent* with only spaces → still disabled (empty state).

**2. Scan animation (loading state)**
- Click *Scan Intent* → textarea becomes read-only, a cyan horizontal line sweeps across it, and the phase readout cycles (`Tokenizing input → Detecting ambiguous phrasing → …`).
- Button shows a spinner + "Scanning…", status pill reads **SCANNING**.
- The animation stays up ≥ ~2.6 s even in `MOCK_SCAN` mode.

**3. Results dashboard (success state)**
- On completion the dashboard appears with cards fading in one after another (staggered).
- Gauge animates to the score; number, band label, and color match the score (≥ 80 cyan, ≥ 55 amber, < 55 red).
- All five sections render: ambiguities (quoted phrase + reason), assumptions, constraints, risks (high → medium → low), and three rewrite cards.
- Empty lists show an explicit "none detected" note rather than a blank card.

**4. Heatmap mode**
- Click **Heatmap Off → On**: ambiguous phrases highlight amber, phrases tied to high-severity risks highlight red, each underlined with a hover tooltip showing the reason; legend and highlight count appear.
- Toggle back off → plain prompt shown again. Button reflects state via `aria-pressed`.

**5. Copy-to-clipboard**
- Click *Copy* on each rewrite → label flips to *Copied*, the `aria-live` region announces "Copied to clipboard", and pasting elsewhere yields the exact rewrite text.
- Deny clipboard permission (or use plain HTTP) → button falls back gracefully to "Press Ctrl+C".

**6. Scan Again (reset)**
- Click **Scan Again** → report disappears, input console returns with your prompt preserved, status pill back to **READY**, heatmap flag cleared.

**7. Error states**
- Remove the API key and set `MOCK_SCAN=false` → scan shows a `role="alert"` banner with a friendly configuration message; *Retry scan* re-runs; typing clears the banner.
- Send `{ "prompt": "" }` directly with curl → `400` with a friendly message:
  ```bash
  curl -s -X POST localhost:3000/api/scan -H 'Content-Type: application/json' -d '{"prompt":""}'
  ```
- Send a non-JSON body → `400`, not a crash.

**8. Keyboard & accessibility**
- Tab order: textarea → *Scan Intent* (or heatmap/scan-again in report) → copy buttons; every control shows a visible cyan focus ring.
- `Ctrl/⌘ + Enter` in the textarea triggers a scan.
- Screen reader: gauge announces "Clarity score: N out of 100"; status pill is `role="status"`; error banner is `role="alert"`; scan phase readout is `aria-live="polite"`.

**9. Responsive**
- At 375 px: single-column layout, buttons full-width where needed, no horizontal scrolling; at ≥ 1024 px: 3-column rewrite grid and 2-column findings grid.

**10. Provider swap**
- Set `LLM_PROVIDER=openrouter` + `OPENROUTER_API_KEY` (see above) → real scans succeed against OpenRouter without code changes.

---

## Project Structure

```
app/
  page.tsx               # main console page (input ↔ report)
  layout.tsx             # metadata + global shell
  globals.css            # tailwind + grid texture + shared classes
  api/scan/route.ts      # POST /api/scan endpoint
components/
  PromptInput.tsx        # textarea, scan button, phase readout
  ScanAnimation.tsx      # horizontal scan-line overlay
  ResultsDashboard.tsx   # full diagnostic report
  ClarityGauge.tsx       # circular 0–100 gauge
  HeatmapView.tsx        # highlighted original prompt
  RewriteCard.tsx        # precise / creative / concise + copy
lib/
  schemas.ts             # Zod schemas (request + model response)
  llm.ts                 # model client, exact system prompt, retry logic
  mock.ts                # MOCK_SCAN local analyzer
  heatmap.ts             # highlight-range builder
store/
  useScanStore.ts        # Zustand store
```

## License

MIT
