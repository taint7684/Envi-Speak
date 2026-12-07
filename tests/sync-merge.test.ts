import { describe, expect, it } from "vitest";
import { mergeRemoteEvents, normalizeSyncSequence } from "../src/lib/sync-merge";
import { replayReviewState } from "../src/lib/replay";
import type { LocalEvent } from "../src/lib/db";
import type { SyncEventRow } from "../src/lib/sync-merge";

function reviewEvent(
  id: string,
  device_id: string,
  sentenceIndex: number,
  sync_seq: string,
): SyncEventRow {
  return {
    id,
    device_id,
    ts: `2026-01-01T10:00:${String(sentenceIndex).padStart(2, "0")}.000Z`,
    type: "review_rated",
    payload: {
      v: 1,
      sentence_id: `S-${sentenceIndex}`,
      rating: 3,
    },
    sync_seq,
  };
}

function asLocalEvent(event: SyncEventRow, profileId: string): LocalEvent {
  return {
    id: event.id,
    profileId,
    device_id: event.device_id,
    ts: event.ts,
    type: event.type,
    payload: event.payload,
  };
}

describe("event sync merge", () => {
  it("normalizes safe numeric sync sequences without losing large string precision", () => {
    expect(normalizeSyncSequence(42)).toBe("42");
    expect(normalizeSyncSequence("9007199254740993")).toBe("9007199254740993");
    expect(() =>
      normalizeSyncSequence(Number.MAX_SAFE_INTEGER + 1),
    ).toThrow(/safe non-negative integer/);
  });

  it("merges offline 5→7 progress once and leaves the cursor monotonic", () => {
    const firstFive = Array.from({ length: 5 }, (_, index) =>
      reviewEvent(`event-${index + 1}`, "desktop", index + 1, String(index + 1)),
    );
    const nextTwo = [
      reviewEvent("event-6", "phone", 6, "6"),
      reviewEvent("event-7", "phone", 7, "7"),
    ];
    const initial = firstFive.map((event) => asLocalEvent(event, "account"));

    const firstMerge = mergeRemoteEvents("account", initial, nextTwo, "5");
    const secondMerge = mergeRemoteEvents(
      "account",
      [...initial, ...firstMerge.toAdd.map((event) => asLocalEvent(event, "account"))],
      nextTwo,
      firstMerge.cursor,
    );
    const replayed = replayReviewState(
      [...initial, ...firstMerge.toAdd.map((event) => asLocalEvent(event, "account"))]
        .map((event) => ({
          id: event.id,
          device_id: event.device_id,
          ts: event.ts,
          type: "review_rated" as const,
          payload: {
            v: 1 as const,
            sentence_id: String(event.payload.sentence_id),
            rating: 3 as const,
          },
        })),
    );

    expect(firstMerge.toAdd).toHaveLength(2);
    expect(firstMerge.cursor).toBe("7");
    expect(secondMerge.toAdd).toHaveLength(0);
    expect(secondMerge.cursor).toBe("7");
    expect(replayed).toHaveLength(7);
  });

  it("does not advance past malformed cursors or conflicting event content", () => {
    expect(() => mergeRemoteEvents("account", [], [], "1.5")).toThrow(
      /Sync cursor/,
    );
    const existing = asLocalEvent(
      reviewEvent("same", "desktop", 1, "1"),
      "account",
    );
    const conflicting = reviewEvent("same", "phone", 1, "2");
    expect(() =>
      mergeRemoteEvents("account", [existing], [conflicting], "1"),
    ).toThrow(/conflicts with immutable local content/);
  });
});
