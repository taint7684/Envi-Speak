import { getSupabaseClient } from "@/lib/supabase";
import { CLOUD_CHUNK_SECONDS, decodeSpeech, SAMPLE_RATE, waveBlob } from "./cloud-audio";
import type { ConversationMode, SpeakingLevel } from "@/lib/ai-router";

type Message = { role: "assistant" | "user"; content: string };

export async function askAi(body: FormData | {
  enabled: true; mode: ConversationMode; messages: Message[]; missionId?: string; level?: SpeakingLevel;
}, signal: AbortSignal) {
  signal.throwIfAborted();
  const headers: Record<string, string> = {};
  try {
    const { data } = await getSupabaseClient().auth.getSession();
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  } catch { /* The API will report unavailable access. */ }
  if (!(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch("/api/conversation", {
    method: "POST", headers, signal, body: body instanceof FormData ? body : JSON.stringify(body),
  });
  const result = await response.json().catch(() => null) as { text?: string; reason?: string } | null;
  if (response.ok && result?.text?.trim()) return result.text.trim();
  if (response.status === 403) throw new Error("AI máy chủ chỉ dành cho chủ sở hữu đã đăng nhập.");
  if (response.status === 429) throw new Error("AI đã tới giới hạn lượt. Bạn vẫn có thể tự đối chiếu.");
  if (response.status === 413) throw new Error("Đoạn ghi âm quá lớn.");
  if (result?.reason === "missing-groq-key") throw new Error("Groq Whisper chưa được cấu hình trên máy chủ.");
  if (result?.reason === "unavailable") throw new Error("AI máy chủ chưa sẵn sàng.");
  throw new Error("AI chưa trả được kết quả.");
}

export async function transcribeWithAi(blob: Blob, signal: AbortSignal, decoded?: Float32Array) {
  const samples = decoded ?? await decodeSpeech(blob);
  const text: string[] = [];
  const chunkLength = SAMPLE_RATE * CLOUD_CHUNK_SECONDS;
  for (let offset = 0; offset < samples.length; offset += chunkLength) {
    const audio = new FormData();
    audio.append("enabled", "true");
    audio.append("audio", waveBlob(samples.subarray(offset, offset + chunkLength)), "turn.wav");
    text.push(await askAi(audio, signal));
  }
  return text.join(" ");
}
