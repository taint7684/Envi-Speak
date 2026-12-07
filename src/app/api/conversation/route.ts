import { CLOUD_CHUNK_SECONDS, cloudAudioSeconds } from "@/lib/cloud-audio";
import config from "../../../../config/ai.json";
import missions from "../../../../data/missions.json";
import { AI_AUDIO_LIMIT, AI_REQUEST_LIMIT, boundedBody, reserveBudget, verifyOwner } from "@/lib/ai-access";
import { levelInstructions, routeConversation, type SpeakingLevel } from "@/lib/ai-router";

export const maxDuration = 25;

const fail = (status: number, reason: string) => Response.json({ fallback: true, reason }, { status });
export async function POST(request: Request) {
  try {
    const owner = await verifyOwner(request);
    if (!owner) return fail(403, "unauthorized");
    if (process.env.AI_FORCE_FAIL === "1") return fail(503, "disabled");
    const type = request.headers.get("Content-Type") ?? "";
    const multipart = type.startsWith("multipart/form-data;");
    const bytes = await boundedBody(request, multipart ? AI_REQUEST_LIMIT : 120_000);
    if (!bytes) return fail(413, "payload-too-large");
    const body = new Response(bytes, { headers: { "Content-Type": type } });

    if (multipart) {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) return fail(503, "missing-groq-key");
      const form = await body.formData().catch(() => null);
      const file = form?.get("audio");
      const duration = file instanceof File && file.size <= AI_AUDIO_LIMIT && file.type === "audio/wav"
        ? cloudAudioSeconds(await file.arrayBuffer()) : null;
      if (form?.get("enabled") !== "true" || !(file instanceof File) ||
        duration === null || duration <= 0 || duration > CLOUD_CHUNK_SECONDS) return fail(400, "invalid-audio");
      const budget = await reserveBudget(owner, request);
      if (budget !== "ok") return fail(budget === "limited" ? 429 : 503, budget);
      const upload = new FormData();
      upload.append("file", file, "turn.wav");
      upload.append("language", "en");
      upload.append("model", config.runtime.sttModel);
      const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: upload,
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]),
      });
      if (!response.ok) return fail(response.status === 429 ? 429 : 503, "groq-unavailable");
      const result = await response.json();
      return typeof result.text === "string" && result.text.trim()
        ? Response.json({ text: result.text.trim() }) : fail(503, "empty-transcript");
    }

    if (!type.startsWith("application/json")) return fail(415, "invalid-content-type");
    const input = await body.json().catch(() => null);
    if (input?.enabled !== true || !["free", "coach", "mission", "speaking", "generate", "explain"].includes(input.mode) ||
        (input.level !== undefined && !Object.hasOwn(levelInstructions, input.level)) ||
        !Array.isArray(input.messages) || !input.messages.length || input.messages.length > 12 ||
        !input.messages.every((message: { role?: unknown; content?: unknown } | null) =>
          message && ["assistant", "user"].includes(String(message.role)) &&
          typeof message.content === "string" && message.content.length <= 10000)) {
      return fail(400, "invalid-input");
    }
    const mission = input.mode === "mission" ? missions.find(({ id }) => id === input.missionId) : undefined;
    if (input.mode === "mission" && !mission) return fail(400, "invalid-mission");
    const budget = await reserveBudget(owner, request);
    if (budget !== "ok") return fail(budget === "limited" ? 429 : 503, budget);
    const result = await routeConversation(input.mode, input.messages, request.signal, fetch, mission, input.level as SpeakingLevel | undefined);
    return result ? Response.json(result) : fail(503, "provider-unavailable");
  } catch {
    return fail(503, "unavailable");
  }
}
