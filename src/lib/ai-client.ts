import { getSupabaseClient } from "@/lib/supabase";
import type { ConversationMode, SpeakingLevel } from "@/lib/ai-router";

type Message = { role: "assistant" | "user"; content: string };

export async function askAi(body: FormData | {
  enabled: true; mode: ConversationMode; messages: Message[]; missionId?: string; level?: SpeakingLevel;
}, signal: AbortSignal) {
  if (signal.aborted) throw new Error("Unavailable");
  const headers: Record<string, string> = {};
  try {
    const { data } = await getSupabaseClient().auth.getSession();
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  } catch {
  }
  if (!(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch("/api/conversation", {
    method: "POST", headers, signal, body: body instanceof FormData ? body : JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Unavailable");
  const result = await response.json() as { text?: string };
  if (!result.text) throw new Error("Unavailable");
  return result.text;
}

export function transcribeWithAi(blob: Blob, signal: AbortSignal) {
  const audio = new FormData();
  audio.append("enabled", "true");
  audio.append("audio", blob, blob.type.includes("mp4") ? "turn.mp4" : "turn.webm");
  return fetch("/api/conversation", {
    method: "POST",
    body: audio,
    signal,
  }).then(async (response) => {
    const payload = await response.json().catch(() => null) as {
      text?: string;
      fallback?: boolean;
      reason?: string;
    } | null;
    if (response.ok && typeof payload?.text === "string" && payload.text.trim()) {
      return payload.text.trim();
    }
    if (response.status === 400) {
      throw new Error(payload?.reason === "missing-groq-key"
        ? "Groq Whisper chưa được cấu hình trên máy chủ."
        : "Dữ liệu ghi âm không hợp lệ.");
    }
    if (response.status === 413) throw new Error("File ghi âm quá lớn.");
    if (response.status === 429) throw new Error("Dịch giọng sang chữ đang tạm đạt giới hạn hôm nay.");
    if (response.status === 503) throw new Error("Groq Whisper đang bận hoặc không phản hồi trong 8 giây.");
    throw new Error("Không thể kết nối dịch giọng sang chữ.");
  });
}
