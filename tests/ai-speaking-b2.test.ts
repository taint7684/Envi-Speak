import { afterEach, describe, expect, it, vi } from "vitest";
import { countConnectors, dueReviewDays, estimateWpm, monologueTopics, retryMatches, suggestedSpeakingReview, topSpeakingErrors, workplaceTasks } from "../src/lib/b2-speaking";
import { boundedBody, ownerAuthorized, reserveBudget, verifyOwner } from "../src/lib/ai-access";
import { parseSpeakingFeedback } from "../src/lib/speaking-feedback";

const { getUser, rpc } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { getUser }, rpc }) }));

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("AI Speaking B2", () => {
  it("measures connectors, spoken time and corrections without assigning a score", () => {
    expect(countConnectors("However, I agree. For example, we could try again.")).toBe(2);
    expect(estimateWpm("We could try again.", 2)).toBe(120);
    expect(retryMatches("I am work in IT, but I met Anna.", ["I am work", "I meet Anna"])).toBe(1);
    expect(monologueTopics).toHaveLength(30);
    expect(workplaceTasks.map(({ scenes }) => scenes.length)).toEqual([10, 10, 10, 10, 10]);
  });

  it("accepts a fenced response with the revised aliases and a trailing comma", () => {
    const input = { understood: "OK", corrected_text: "I work.", natural_version: "I work in IT.",
      reuse_phrase: "I work in IT.", vocab: [], confidence: "high",
      errors: [{ original: "am work", fixed: "work", rule: "Dùng động từ chính.", example: "I work.", category: "grammar" }] };
    const parsed = parseSpeakingFeedback("~~~json\n" + JSON.stringify(input).replace(/}$/, ",}") + "\n~~~");
    expect(parsed?.errors[0]?.fix).toBe("work");
  });

  it("schedules 1, 3 and 7 days, and removes each completed review", () => {
    const start = "2026-12-01T08:00:00.000Z";
    const review = { id: "a", type: "ai_speaking_session_completed", ts: start,
      payload: { topic_id: "intro", review_days: dueReviewDays(start) } };
    expect(suggestedSpeakingReview([review], Date.parse(start))).toBeUndefined();
    const tomorrow = Date.parse("2026-12-02T08:00:00.000Z");
    expect(suggestedSpeakingReview([review], tomorrow)?.slot).toBe(0);
    expect(suggestedSpeakingReview([review, { ...review, id: "b", payload: { ...review.payload, review_of: "a", review_slot: "0" } }], tomorrow)).toBeUndefined();
  });

  it("counts repeated corrections across recordings only once per recording", () => {
    const event = { id: "1", type: "speaking_notebook_saved", ts: "", payload: { recording_id: "x", errors: ["am work"] } };
    expect(topSpeakingErrors([event, { ...event, id: "2" }])[0].attempts.size).toBe(1);
  });

  it("checks the server-verified owner, then reserves budget through the durable RPC", async () => {
    vi.stubEnv("ENVI_AI_USER_ID", "owner");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "publishable-test");
    vi.stubEnv("SUPABASE_AI_SECRET_KEY", "server-test");
    const request = new Request("http://localhost", { headers: { Authorization: "Bearer session" } });
    expect(ownerAuthorized("owner", { id: "visitor" })).toBe(false);
    getUser.mockResolvedValueOnce({ data: { user: { id: "visitor" } } }).mockResolvedValueOnce({ data: { user: { id: "owner" } } });
    expect(await verifyOwner(request)).toBeNull();
    expect(await verifyOwner(request)).toBe("owner");
    rpc.mockReturnValue({ abortSignal: vi.fn().mockResolvedValue({ data: false }) });
    expect(await reserveBudget("owner", request)).toBe("limited");
    expect(rpc).toHaveBeenCalledWith("envi_reserve_ai", { p_owner: "owner", p_ip: expect.stringMatching(/^[a-f0-9]{64}$/) });
    rpc.mockReturnValue({ abortSignal: vi.fn().mockResolvedValue({ data: null, error: { code: "unavailable" } }) });
    expect(await reserveBudget("owner", request)).toBe("unavailable");
    expect(await boundedBody(new Request("http://localhost", { method: "POST", body: "1234" }), 3)).toBeNull();
  });
});
