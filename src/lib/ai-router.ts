import config from "../../config/ai.json";

type Provider = keyof typeof providerKeys;
export type ConversationMode = "free" | "coach" | "mission";
type Message = { role: "assistant" | "user"; content: string };

const providerKeys = { groq: "GROQ_API_KEY", gemini: "GEMINI_API_KEY", openrouter: "OPENROUTER_API_KEY" } as const;
const endpoints = { groq: "https://api.groq.com/openai/v1/chat/completions", openrouter: "https://openrouter.ai/api/v1/chat/completions" };
const prompts: Record<ConversationMode, string> = {
  free: "Be a patient colleague. Keep the reply at most 25 words. End with one open question that gives the learner time to speak. Never correct during the conversation.",
  coach: "After the learner's completed turn, give exactly three short lines: a specific thing you understood, one natural rephrasing, and one phrase to reuse. Begin with encouragement. Do not score.",
  mission: "Roleplay the partner in the given mission. Guide the learner toward the goal. Introduce the given complication by the second reply and ask how to solve it. Keep replies short and stay in role.",
};
const cooldown = new Map<Provider, number>();
const usage = new Map<string, number>();

export function reserveAiRequest(owner: string, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10);
  const key = `${owner}:${day}`;
  for (const old of usage.keys()) if (!old.endsWith(day)) usage.delete(old);
  const count = usage.get(key) ?? 0;
  if (count >= config.runtime.maxRequestsPerDay) return false;
  usage.set(key, count + 1);
  return true;
}

export async function routeConversation(
  mode: ConversationMode, messages: Message[], signal: AbortSignal,
  request: typeof fetch = fetch,
  mission?: { goal: string; opening: string; twist: string },
) {
  const deadline = Date.now() + config.runtime.turnTimeoutMs;
  const context = mission ? ` Goal: ${mission.goal} Opening: ${mission.opening} Complication: ${mission.twist}` : "";
  const instruction = `Speak in simple English only. Use common words. ${prompts[mode]}${context}`;
  for (const name of config.routing.conversation) {
    if (!(name in providerKeys)) continue;
    const provider = name as Provider;
    const key = process.env[providerKeys[provider]];
    const remaining = deadline - Date.now();
    if (remaining <= 0 || signal.aborted) break;
    if (!key || (cooldown.get(provider) ?? 0) > Date.now()) continue;
    const model = config.providers[provider].model;
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(Math.min(remaining, config.runtime.providerTimeoutMs))]);
    try {
      const reply = provider === "gemini"
        ? await request(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
            method: "POST", signal: requestSignal,
            headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: instruction }] },
              contents: messages.map((message) => ({
                role: message.role === "assistant" ? "model" : "user", parts: [{ text: message.content }],
              })),
            }),
          })
        : await request(endpoints[provider], {
            method: "POST", signal: requestSignal,
            headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model, messages: [{ role: "system", content: instruction }, ...messages] }),
          });
      if (!reply.ok) {
        const retry = Number(reply.headers.get("Retry-After"));
        if (reply.status === 429) cooldown.set(provider, Date.now() + (retry > 0 ? retry * 1000 : 30000));
        else if (reply.status >= 500) cooldown.set(provider, Date.now() + 5000);
        continue;
      }
      const data = await reply.json();
      const text = provider === "gemini"
        ? data.candidates?.[0]?.content?.parts?.[0]?.text
        : data.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim()) continue;
      if (mode === "free" && (text.trim().split(/\s+/).length > 25 || !text.trim().endsWith("?"))) continue;
      return { text: text.trim(), provider };
    } catch {
      if (!signal.aborted) cooldown.set(provider, Date.now() + 5000);
    }
  }
  return null;
}
