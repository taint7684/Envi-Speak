import { z } from "zod";

export const speakingFeedbackSchema = z.object({
  understood: z.string().min(1),
  corrected_text: z.string().min(1),
  errors: z.array(z.preprocess((value) => {
    if (!value || typeof value !== "object") return value;
    const entry = value as Record<string, unknown>;
    return { ...entry, span: entry.span ?? entry.original, fix: entry.fix ?? entry.fixed,
      explain_vi: entry.explain_vi ?? entry.rule, example_en: entry.example_en ?? entry.example,
      type: entry.type ?? "grammar" };
  }, z.object({
    span: z.string(),
    type: z.enum(["grammar", "word", "order", "register"]),
    fix: z.string(),
    explain_vi: z.string(),
    example_en: z.string(),
    maybe_stt_error: z.boolean().optional(),
    category: z.string().optional(),
  }))).transform((errors) => errors.slice(0, 3)),
  natural_version: z.string().min(1),
  reuse_phrase: z.string().min(1),
  vocab: z.array(z.object({
    word: z.string().min(1),
    meaning_vi: z.string().min(1),
    example_en: z.string().min(1),
  })),
  confidence: z.enum(["low", "medium", "high"]),
  framework_check: z.array(z.object({ component: z.string(), present: z.boolean(), comment: z.string() })).optional(),
});

export type SpeakingFeedback = z.infer<typeof speakingFeedbackSchema>;

export function parseSpeakingFeedback(text: string): SpeakingFeedback | null {
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end < start) return null;
    const json = text.slice(start, end + 1);
    try { return speakingFeedbackSchema.parse(JSON.parse(json)); }
    catch {
      // Remove trailing commas between JSON tokens, leaving quoted text untouched.
      const repaired = json.replace(/"(?:[^"\\]|\\.)*"|,\s*(?=[}\]])/g, (part) => part.startsWith('"') ? part : "");
      return speakingFeedbackSchema.parse(JSON.parse(repaired));
    }
  } catch {
    return null;
  }
}
