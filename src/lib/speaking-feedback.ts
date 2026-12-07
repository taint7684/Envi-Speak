import { z } from "zod";

export const speakingFeedbackSchema = z.object({
  understood: z.string().min(1),
  corrected_text: z.string().min(1),
  errors: z.array(z.object({
    span: z.string(),
    type: z.enum(["grammar", "word", "order", "register"]),
    fix: z.string(),
    explain_vi: z.string(),
    example_en: z.string(),
    maybe_stt_error: z.boolean().optional(),
  })),
  natural_version: z.string().min(1),
  reuse_phrase: z.string().min(1),
  vocab: z.array(z.object({
    word: z.string().min(1),
    meaning_vi: z.string().min(1),
    example_en: z.string().min(1),
  })),
  confidence: z.enum(["low", "medium", "high"]),
});

export type SpeakingFeedback = z.infer<typeof speakingFeedbackSchema>;

export function parseSpeakingFeedback(text: string): SpeakingFeedback | null {
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end < start) return null;
    return speakingFeedbackSchema.parse(JSON.parse(text.slice(start, end + 1)));
  } catch {
    return null;
  }
}
