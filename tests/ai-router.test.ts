import { afterEach, expect, it, vi } from "vitest";
import { routeConversation } from "../src/lib/ai-router";

afterEach(() => vi.unstubAllEnvs());

it("tries Groq, Gemini and OpenRouter in order on 429 and 503", async () => {
  for (const key of ["GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY"]) vi.stubEnv(key, "test");
  const request = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "What happened next?" } }] }));
  const reply = await routeConversation("free", [{ role: "user", content: "I finished a task." }], new AbortController().signal, request);
  expect(reply?.provider).toBe("openrouter");
  expect(request.mock.calls.map(([url]) => new URL(String(url)).hostname)).toEqual([
    "api.groq.com", "generativelanguage.googleapis.com", "openrouter.ai",
  ]);
});

it("makes no provider calls when the turn is cancelled", async () => {
  const controller = new AbortController();
  controller.abort();
  const request = vi.fn<typeof fetch>();
  await expect(routeConversation("free", [], controller.signal, request)).resolves.toBeNull();
  expect(request).not.toHaveBeenCalled();
});
