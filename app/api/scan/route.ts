import { NextResponse } from "next/server";
import { ScanRequestSchema } from "@/lib/schemas";
import { analyzePrompt, ScanError } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(status: number, message: string): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/**
 * POST /api/scan
 * Body:   { "prompt": string }
 * 200:    validated ScanResult JSON
 * 400:    malformed body or invalid prompt
 * 500:    server misconfiguration (missing key, bad provider)
 * 502:    upstream provider / malformed model output
 * 504:    upstream timeout
 */
export async function POST(request: Request): Promise<NextResponse> {
  // 1. Parse the raw body — invalid JSON is a client error, not a crash.
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse(
      400,
      'Request body must be JSON, e.g. { "prompt": "your prompt here" }.'
    );
  }

  // 2. Validate the request with Zod before doing any work.
  const parsedBody = ScanRequestSchema.safeParse(raw);
  if (!parsedBody.success) {
    const issue = parsedBody.error.issues[0];
    const message = issue
      ? `${issue.path.join(".") || "prompt"}: ${issue.message}`
      : "Invalid request body.";
    return errorResponse(400, message);
  }

  // 3. Run the scan. analyzePrompt validates the model's JSON with Zod and
  //    throws ScanError with an HTTP status + user-safe message.
  try {
    const result = await analyzePrompt(parsedBody.data.prompt);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ScanError) {
      return errorResponse(error.status, error.message);
    }
    console.error("[api/scan] unexpected error:", error);
    return errorResponse(
      500,
      "Something went wrong while scanning. Please try again."
    );
  }
}
