import { createClient } from "@supabase/supabase-js";
import config from "../../../../config/ai.json";
import missions from "../../../../data/missions.json";
import { levelInstructions, reserveAiRequest, routeConversation, type SpeakingLevel } from "@/lib/ai-router";

export async function POST(request: Request) {
  if (process.env.AI_FORCE_FAIL === "1") return Response.json({ fallback: true }, { status: 503 });
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  const owner = process.env.ENVI_AI_USER_ID;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try {
    const type = request.headers.get("Content-Type") ?? "";
    if (type.includes("multipart/form-data")) {
      const length = Number(request.headers.get("Content-Length"));
      if (length > 5_500_000) return Response.json({ fallback: true }, { status: 413 });
      const form = await request.formData();
      const file = form.get("audio");
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) return Response.json({ fallback: true, reason: "missing-groq-key" }, { status: 400 });
      if (form.get("enabled") !== "true" || !(file instanceof File) || file.size === 0 ||
          file.size > 5_000_000) return Response.json({ fallback: true, reason: "invalid-audio" }, { status: 400 });
      if (!reserveAiRequest(owner || "public-stt")) return Response.json({ fallback: true, reason: "daily-limit" }, { status: 429 });
      const upload = new FormData();
      upload.append("file", file);
      upload.append("model", config.runtime.sttModel);
      const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: upload,
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(config.runtime.providerTimeoutMs)]),
      });
      if (!response.ok) return Response.json({ fallback: true }, { status: 503 });
      const result = await response.json();
      return typeof result.text === "string" && result.text.trim()
        ? Response.json({ text: result.text.trim() })
        : Response.json({ fallback: true }, { status: 503 });
    }
    if (token && owner && url && key) {
      const auth = createClient(url, key, { auth: { persistSession: false } }).auth;
      const { data } = await auth.getUser(token);
      if (data.user?.id !== owner) return Response.json({ fallback: true, reason: "unauthorized" }, { status: 403 });
    }
    const input = await request.json();
    if (input.enabled !== true || !["free", "coach", "mission", "speaking", "generate"].includes(input.mode) ||
        (input.level !== undefined && !Object.hasOwn(levelInstructions, input.level)) ||
        !Array.isArray(input.messages) || !input.messages.length || input.messages.length > 12 ||
        !input.messages.every((message: { role?: unknown; content?: unknown } | null) =>
          message && ["assistant", "user"].includes(String(message.role)) &&
          typeof message.content === "string" && message.content.length <= 2000)) {
      return Response.json({ fallback: true }, { status: 400 });
    }
    const mission = input.mode === "mission" ? missions.find(({ id }) => id === input.missionId) : undefined;
    if (input.mode === "mission" && !mission) return Response.json({ fallback: true }, { status: 400 });
    if (!reserveAiRequest(owner || "public-ai")) return Response.json({ fallback: true, reason: "daily-limit" }, { status: 429 });
    const result = await routeConversation(input.mode, input.messages, request.signal, fetch, mission, input.level as SpeakingLevel | undefined);
    return result ? Response.json(result) : Response.json({ fallback: true }, { status: 503 });
  } catch {
    return Response.json({ fallback: true }, { status: 503 });
  }
}
