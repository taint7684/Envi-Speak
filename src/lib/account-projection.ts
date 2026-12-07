import type { LocalEvent, NotebookItem } from "./db";

export const snapshotType = "account_data_changed";

export type Change =
  | { store: "preferences"; key: string; value: unknown }
  | { store: "notebook"; key: string; item: Omit<NotebookItem, "profileId"> };

type VersionedChange = { change: Change; order: string };
export const preferenceKeys = /^(?:theme|speaking-level|speaking-mode|speaking-note:.+|b2-assessment:.+)$/;

export function changesOf(event: LocalEvent): Change[] {
  if (event.type !== snapshotType || event.payload.v !== 1 || !Array.isArray(event.payload.changes)) return [];
  return event.payload.changes.filter((change: Change | null): change is Change => {
    if (!change || typeof change.key !== "string" || !change.key) return false;
    if (change.store === "preferences") return preferenceKeys.test(change.key);
    if (change.store !== "notebook" || !change.item || change.item.id !== change.key) return false;
    const item = change.item;
    return ["vocab", "error"].includes(item.kind) && ["new", "review", "known"].includes(item.status)
      && typeof item.content === "string" && typeof item.createdAt === "string"
      && typeof item.updatedAt === "string" && Number.isInteger(item.reviewCount);
  });
}

export function latestAccountChanges(events: readonly LocalEvent[], profileId: string) {
  const winners = new Map<string, VersionedChange>();
  for (const event of events) {
    if (event.profileId !== profileId) continue;
    const order = `${new Date(event.ts).toISOString()}|${event.device_id}|${event.id}`;
    for (const change of changesOf(event)) {
      const key = `${change.store}:${change.key}`;
      if ((winners.get(key)?.order ?? "") < order) winners.set(key, { change, order });
    }
  }
  return winners;
}
