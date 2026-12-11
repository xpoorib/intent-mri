import { ScanResultSchema, type ScanResult } from "./schemas";
import { generateMockScan } from "./mock";

/**
 * The exact system prompt required by the product spec.
 * It is sent verbatim on every scan so the model's JSON contract stays stable.
 */
export const SYSTEM_PROMPT = `You are an expert prompt analyst. Analyze the user's prompt for clarity, ambiguity, hidden assumptions, missing constraints, and misunderstanding risk.

Return ONLY valid JSON with this exact structure:
{
  "clarity_score": number,
  "ambiguities": [
    { "text": string, "reason": string }
  ],
  "hidden_assumptions": [string],
  "missing_constraints": [string],
  "misunderstanding_risks": [
    { "risk": string, "severity": "low" | "medium" | "high" }
  ],
  "rewrites": {
    "precise": string,
    "creative": string,
    "concise": string
  }
}

Rules:
- clarity_score must be an integer between 0 and 100.
- Every ambiguity must quote the exact risky phrase from the prompt.
- Rewrites must preserve the user's original intent.
- Do not include markdown, comments, or text outside the JSON.`;

/** Sent only after the first reply fails validation — a stricter retry. */
const RETRY_INSTRUCTION = `Your previous reply could not be parsed as the required JSON object. Reply again with ONLY the raw JSON object — no markdown fences, no commentary, no code block markers. Use exactly these keys: clarity_score, ambiguities, hidden_assumptions, missing_constraints, misunderstanding_risks, rewrites.`;

const REQUEST_TIMEOUT_MS = 60_000;

/**
 * An error that carries an HTTP status and a message safe to show to the user.
 * Everything thrown out of `analyzePrompt` is either a ScanError or gets
 * converted to a generic 500 by the route handler.
 */
export class ScanError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ScanError";
    this.status = status;
  }
}

type Provider = "openai" | "openrouter";

interface ProviderConfig {
  provider: Provider;
  apiKey: string;
  baseUrl: string;
  model: string;
}

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Resolve provider settings from environment variables.
 * Throws a user-friendly ScanError(500) when misconfigured.
 */
function resolveConfig(): ProviderConfig {
  const rawProvider = (process.env.LLM_PROVIDER ?? "openai").toLowerCase();
  if (rawProvider !== "openai" && rawProvider !== "openrouter") {
    throw new ScanError(
      `Unsupported LLM_PROVIDER "${rawProvider}". Use "openai" or "openrouter".`,
      500
    );
  }
  const provider: Provider = rawProvider;

  const apiKey =
    provider === "openai"
      ? process.env.OPENAI_API_KEY
      : process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new ScanError(
      provider === "openai"
        ? "OPENAI_API_KEY is not configured on the server. Add it to .env.local (see .env.example), or set MOCK_SCAN=true to try the demo analyzer."
        : "OPENROUTER_API_KEY is not configured on the server. Add it to .env.local (see .env.example), or set MOCK_SCAN=true to try the demo analyzer.",
      500
    );
  }

  const baseUrl = trimTrailingSlash(
    provider === "openai"
      ? process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"
      : process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1"
  );

  const model =
    process.env.LLM_MODEL ??
    (provider === "openai" ? "gpt-4o-mini" : "openai/gpt-4o-mini");

  return { provider, apiKey, baseUrl, model };
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * Call the provider's /chat/completions endpoint and return the raw text
 * content of the first choice. Maps transport and HTTP failures onto
 * friendly ScanErrors.
 */
async function callModel(
  config: ProviderConfig,
  messages: ChatMessage[]
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: 0.2,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new ScanError(
          `The ${config.provider} provider rejected the API key. Check ${config.provider === "openai" ? "OPENAI_API_KEY" : "OPENROUTER_API_KEY"} in .env.local.`,
          502
        );
      }
      if (response.status === 404) {
        throw new ScanError(
          `Model "${config.model}" was not found on ${config.provider}. Check LLM_MODEL in .env.local.`,
          502
        );
      }
      if (response.status === 429) {
        throw new ScanError(
          "The model provider rate-limited the request. Wait a moment and scan again.",
          502
        );
      }
      const detail = await response.text().catch(() => "");
      throw new ScanError(
        `The model provider returned an error (HTTP ${response.status}).${detail ? ` ${detail.slice(0, 200)}` : ""}`,
        502
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim().length === 0) {
      throw new ScanError("The model returned an empty response. Try again.", 502);
    }
    return content;
  } catch (error) {
    if (error instanceof ScanError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new ScanError(
        "The scan timed out waiting for the model. Try again.",
        504
      );
    }
    if (error instanceof TypeError) {
      throw new ScanError(
        "Could not reach the model provider. Check the server's network connection.",
        502
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pull the first JSON object out of a model reply.
 * Tolerates ```json fences and stray prose around the object; anything else
 * throws, which the caller treats as "parse failed".
 */
function extractJsonObject(raw: string): unknown {
  let text = raw.trim();

  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) text = fenced[1].trim();

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("No JSON object found in model response.");
  }
  return JSON.parse(text.slice(start, end + 1));
}

/** Parse + validate a raw reply. Returns null when anything is off. */
function tryValidate(raw: string): ScanResult | null {
  try {
    const parsed = ScanResultSchema.safeParse(extractJsonObject(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Full scan pipeline:
 *  1. MOCK_SCAN=true short-circuits to the deterministic local analyzer.
 *  2. Send the exact system prompt + the user's prompt.
 *  3. Validate the reply against ScanResultSchema.
 *  4. On failure, retry ONCE with a stricter instruction that includes the
 *     failed reply so the model can correct itself.
 *  5. If the retry also fails, surface a 502 with a friendly message.
 */
export async function analyzePrompt(prompt: string): Promise<ScanResult> {
  if (process.env.MOCK_SCAN === "true") {
    return generateMockScan(prompt);
  }

  const config = resolveConfig();

  const baseMessages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: `Analyze this prompt:\n\n${prompt}` },
  ];

  const firstRaw = await callModel(config, baseMessages);
  const first = tryValidate(firstRaw);
  if (first) return first;

  const retryMessages: ChatMessage[] = [
    ...baseMessages,
    { role: "assistant", content: firstRaw },
    { role: "user", content: RETRY_INSTRUCTION },
  ];
  const secondRaw = await callModel(config, retryMessages);
  const second = tryValidate(secondRaw);
  if (second) return second;

  throw new ScanError(
    "The model returned malformed JSON twice in a row. Try again, or switch LLM_MODEL to a stronger model.",
    502
  );
}
