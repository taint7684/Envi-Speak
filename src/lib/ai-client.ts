import { getSupabaseClient } from "@/lib/supabase";
import type { ConversationMode, SpeakingLevel } from "@/lib/ai-router";

type Message = { role: "assistant" | "user"; content: string };

export async function askAi(body: FormData | {
  enabled: true; mode: ConversationMode; messages: Message[]; missionId?: string; level?: SpeakingLevel;
}, signal: AbortSignal) {
  const { data } = await getSupabaseClient().auth.getSession();
  if (signal.aborted || !data.session) throw new Error("Unavailable");
  const headers: Record<string, string> = { Authorization: `Bearer ${data.session.access_token}` };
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
  return askAi(audio, signal);
}
