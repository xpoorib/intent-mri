import { z } from "zod";

/**
 * Zod schemas shared by the API route (request + model-response validation)
 * and the client (defensive validation of whatever the API returns).
 */

export const SeveritySchema = z.enum(["low", "medium", "high"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const AmbiguitySchema = z.object({
  /** The exact risky phrase quoted from the user's prompt. */
  text: z.string().min(1),
  /** Why the phrase is ambiguous. */
  reason: z.string().min(1),
});
export type Ambiguity = z.infer<typeof AmbiguitySchema>;

export const MisunderstandingRiskSchema = z.object({
  risk: z.string().min(1),
  severity: SeveritySchema,
});
export type MisunderstandingRisk = z.infer<typeof MisunderstandingRiskSchema>;

export const RewritesSchema = z.object({
  precise: z.string().min(1),
  creative: z.string().min(1),
  concise: z.string().min(1),
});
export type Rewrites = z.infer<typeof RewritesSchema>;

/** The exact JSON contract the model must return. */
export const ScanResultSchema = z.object({
  clarity_score: z.number().int().min(0).max(100),
  ambiguities: z.array(AmbiguitySchema),
  hidden_assumptions: z.array(z.string().min(1)),
  missing_constraints: z.array(z.string().min(1)),
  misunderstanding_risks: z.array(MisunderstandingRiskSchema),
  rewrites: RewritesSchema,
});
export type ScanResult = z.infer<typeof ScanResultSchema>;

/** Request body for POST /api/scan. */
export const ScanRequestSchema = z.object({
  prompt: z
    .string({ required_error: "prompt is required." })
    .trim()
    .min(1, "Prompt cannot be empty.")
    .max(12_000, "Prompt must be 12,000 characters or fewer."),
});
export type ScanRequest = z.infer<typeof ScanRequestSchema>;
