import { expect, it } from "vitest";
import { latestAccountChanges } from "../src/lib/account-projection";
import type { LocalEvent } from "../src/lib/db";

const snapshot = (profileId: string, id: string, ts: string, changes: unknown[]): LocalEvent => ({
  profileId, id, ts, device_id: "device-1", type: "account_data_changed", payload: { v: 1, changes },
});

it("keeps the latest preference for the requested account regardless of arrival order", () => {
  const first = snapshot("first", "a", "2026-12-05T00:00:00Z", [{ store: "preferences", key: "theme", value: "light" }]);
  const latest = snapshot("first", "b", "2026-12-06T00:00:00Z", [{ store: "preferences", key: "theme", value: "dark" }]);
  const other = snapshot("other", "c", "2026-12-07T00:00:00Z", [{ store: "preferences", key: "theme", value: "light" }]);
  expect(latestAccountChanges([latest, other, first], "first").get("preferences:theme")?.change)
    .toEqual({ store: "preferences", key: "theme", value: "dark" });
  expect(latestAccountChanges([latest, other, first], "other").get("preferences:theme")?.change)
    .toEqual({ store: "preferences", key: "theme", value: "light" });
});

it("projects notebook review state and ignores device preferences and malformed rows", () => {
  const event = snapshot("first", "a", "2026-12-06T00:00:00Z", [
    { store: "preferences", key: "deviceId", value: "ignore" },
    { store: "notebook", key: "broken", item: null },
    { store: "notebook", key: "entry", item: {
      id: "entry", kind: "vocab", content: "Follow up", status: "known",
      createdAt: "2026-12-05", updatedAt: "2026-12-06", reviewCount: 2,
    } },
  ]);
  const projection = latestAccountChanges([event], "first");
  expect([...projection.keys()]).toEqual(["notebook:entry"]);
  expect(projection.get("notebook:entry")?.change).toMatchObject({ item: { status: "known", reviewCount: 2 } });
});
