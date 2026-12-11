import type { ScanResult, Severity } from "./schemas";

/**
 * Deterministic local analyzer used when MOCK_SCAN=true.
 *
 * It runs the same diagnostic pipeline as the LLM path — vague-term
 * detection, assumption/constraint gap analysis, severity ranking, and
 * three rewrites — using heuristics instead of a model. This keeps the
 * entire app runnable (and testable) without an API key.
 */

interface VagueTerm {
  /** Lowercase lookup key (also the match pattern). */
  key: string;
  /** Why this kind of phrase is risky. */
  reason: string;
  severity: Severity;
}

const VAGUE_TERMS: VagueTerm[] = [
  { key: "good", reason: "\"good\" has no measurable definition — the quality bar is unstated.", severity: "medium" },
  { key: "great", reason: "\"great\" is subjective; the model cannot verify when it has achieved it.", severity: "medium" },
  { key: "best", reason: "\"best\" implies a comparison set that was never provided.", severity: "high" },
  { key: "professional", reason: "\"professional\" covers many registers; the target register is unstated.", severity: "medium" },
  { key: "nice", reason: "\"nice\" is a preference with no criteria attached.", severity: "low" },
  { key: "modern", reason: "\"modern\" is time-relative and design-taste dependent.", severity: "medium" },
  { key: "user-friendly", reason: "\"user-friendly\" names no user, task, or usability threshold.", severity: "medium" },
  { key: "easy", reason: "\"easy\" for whom? The intended skill level is missing.", severity: "medium" },
  { key: "fast", reason: "\"fast\" has no latency, budget, or hardware target.", severity: "medium" },
  { key: "quick", reason: "\"quick\" has no time bound the model can optimize against.", severity: "medium" },
  { key: "soon", reason: "\"soon\" gives no deadline the model can plan around.", severity: "high" },
  { key: "asap", reason: "\"asap\" conveys urgency without a concrete date or time.", severity: "high" },
  { key: "somehow", reason: "\"somehow\" delegates the method entirely, leaving the approach unbounded.", severity: "high" },
  { key: "etc", reason: "\"etc\" hides an open-ended list — the model must guess what else belongs.", severity: "medium" },
  { key: "and so on", reason: "\"and so on\" leaves the enumeration unfinished and unbounded.", severity: "medium" },
  { key: "optimize", reason: "\"optimize\" does not name the objective function or trade-offs.", severity: "high" },
  { key: "improve", reason: "\"improve\" does not say which metric moves, or from what baseline.", severity: "high" },
  { key: "quality", reason: "\"quality\" is not operationalized into any checkable property.", severity: "medium" },
  { key: "appropriate", reason: "\"appropriate\" delegates the judgment call back to the model.", severity: "medium" },
  { key: "reasonable", reason: "\"reasonable\" has no threshold, so any output can claim it.", severity: "medium" },
  { key: "robust", reason: "\"robust\" names no failure mode or test the result must survive.", severity: "medium" },
  { key: "compelling", reason: "\"compelling\" is a taste judgment with no audience or criterion.", severity: "low" },
  { key: "engaging", reason: "\"engaging\" does not specify for whom or by which measure.", severity: "low" },
  { key: "some", reason: "\"some\" leaves the quantity undefined — the model must invent a count.", severity: "medium" },
  { key: "various", reason: "\"various\" never enumerates which items are in scope.", severity: "medium" },
  { key: "few", reason: "\"few\" is a count with no actual number behind it.", severity: "medium" },
  { key: "polished", reason: "\"polished\" implies an editorial standard that was never described.", severity: "low" },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function findVagueTerms(
  text: string
): Array<VagueTerm & { quote: string }> {
  const lower = text.toLowerCase();
  const found: Array<VagueTerm & { quote: string }> = [];

  for (const entry of VAGUE_TERMS) {
    const isPhrase = entry.key.includes(" ");
    const index = isPhrase
      ? lower.indexOf(entry.key)
      : lower.search(new RegExp(`\\b${entry.key}\\b`));
    if (index === -1) continue;
    if (found.some((f) => f.key === entry.key)) continue;
    found.push({
      ...entry,
      quote: text.slice(index, index + entry.key.length),
    });
  }
  return found;
}

const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

export function generateMockScan(prompt: string): ScanResult {
  const text = prompt.trim();
  const words = text.split(/\s+/).filter(Boolean);

  // --- Ambiguities -------------------------------------------------------
  const found = findVagueTerms(text);
  const ambiguities = found.map((f) => ({ text: f.quote, reason: f.reason }));

  // --- Hidden assumptions ------------------------------------------------
  const hiddenAssumptions: string[] = [];
  if (!/\b(audience|target users?|users?|customers?|readers?|clients?|stakeholders?)\b/i.test(text)) {
    hiddenAssumptions.push(
      "Assumes the model already knows who the output is for; no audience is named."
    );
  }
  if (!/\b(tone|voice|style|formal|casual|playful|friendly|professional)\b/i.test(text)) {
    hiddenAssumptions.push(
      "Assumes a default tone of voice that happens to match the writer's intent."
    );
  }
  if (!/\b(deadline|timeline|budget|asap|urgent|by \w+day)\b/i.test(text)) {
    hiddenAssumptions.push(
      "Assumes there is no deadline, budget, or scheduling constraint."
    );
  }
  if (!/\b(format|json|markdown|bullet|table|csv|email|essay|report|blog|list)\b/i.test(text)) {
    hiddenAssumptions.push(
      "Assumes the output format is self-evident from context."
    );
  }
  if (hiddenAssumptions.length < 2) {
    hiddenAssumptions.push(
      "Assumes the model shares the writer's unstated background context."
    );
  }
  if (hiddenAssumptions.length < 2) {
    hiddenAssumptions.push(
      "Assumes \"looks good\" is an acceptable success criterion rather than a measurable bar."
    );
  }

  // --- Missing constraints ------------------------------------------------
  const missingConstraints: string[] = [];
  if (!/\b(length|word count|words|pages?|short|long|concise|under|maximum|max)\b/i.test(text)) {
    missingConstraints.push("No output length or scope limit is specified.");
  }
  if (!/\b(format|json|markdown|bullet|table|csv|outline|step-by-step)\b/i.test(text)) {
    missingConstraints.push("No required output format is specified.");
  }
  if (!/\b(must|do not|don't|avoid|never|exclude|required|include)\b/i.test(text)) {
    missingConstraints.push("No hard requirements or exclusions are stated.");
  }
  if (!/\b(example|sample|template|for instance|like this)\b/i.test(text)) {
    missingConstraints.push(
      "No example or template anchors the expected output."
    );
  }
  if (!/\b(success|criteria|goal|objective|metric|measure|acceptable)\b/i.test(text)) {
    missingConstraints.push("Success criteria are not defined.");
  }

  // --- Misunderstanding risks ---------------------------------------------
  const risks: ScanResult["misunderstanding_risks"] = found
    .slice(0, 5)
    .map((f) => ({
      risk: `The phrase "${f.quote}" is open to multiple readings, so the model may optimize for the wrong one.`,
      severity: f.severity,
    }));

  if (missingConstraints.includes("No required output format is specified.")) {
    risks.push({
      risk: "Without a required output format, the model may return prose when a table, list, or JSON was expected.",
      severity: "medium",
    });
  }
  if (risks.length === 0) {
    risks.push({
      risk: "The prompt is open-ended enough that the model may guess the wrong deliverable.",
      severity: "low",
    });
  }
  risks.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  // --- Clarity score --------------------------------------------------------
  let score = 90;
  score -= 9 * found.length;
  score -= 6 * Math.max(0, 3 - missingConstraints.length);
  if (words.length < 12) score -= 8;
  if (words.length < 6) score -= 12;
  score = clamp(Math.round(score), 4, 97);

  // --- Rewrites --------------------------------------------------------------
  const single = text.replace(/\s+/g, " ");

  const precise = `${single}

Confirm these before finalizing:
1. Target audience and use case.
2. Required output format (list, table, JSON, prose...).
3. Length or scope limit.
4. Must-include points and explicit exclusions.
5. What a successful result looks like.`;

  const creative = `${single}

Take one unexpected but relevant angle: open with a vivid image, restructure the answer so the key insight lands first, and end with a line worth quoting — without drifting from the core request.`;

  let concise = single
    .replace(
      /\b(very|really|just|basically|actually|quite|rather|in order to|kind of|sort of|please|kindly|at this point in time)\b/gi,
      " "
    )
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .trim();
  if (concise.length === 0) concise = single;

  return {
    clarity_score: score,
    ambiguities,
    hidden_assumptions: hiddenAssumptions,
    missing_constraints: missingConstraints,
    misunderstanding_risks: risks,
    rewrites: { precise, creative, concise },
  };
}
