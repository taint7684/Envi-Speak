import { createUuid, getDeviceId, getLocalDb, type LocalEvent, type NotebookItem } from "@/lib/db";

import { changesOf, latestAccountChanges, preferenceKeys, snapshotType, type Change } from "./account-projection";

export const cloudChanged = "envi:cloud-changed";
async function applyChange(profileId: string, change: Change) {
  const db = getLocalDb();
  if (change.store === "preferences") {
    await db.preferences.put({ profileId, key: change.key, value: change.value });
  } else {
    const local = await db.notebook.get(change.key);
    // IndexedDB uses a global id index. Never overwrite a row owned by another account.
    if (!local || local.profileId === profileId) {
      await db.notebook.put({ ...change.item, id: change.key, profileId });
    }
  }
}

export async function projectAccountChanges(profileId: string, events: LocalEvent[], remote: LocalEvent[]) {
  const affected = new Set(remote.flatMap(changesOf).map(({ store, key }) => `${store}:${key}`));
  if (affected.size) {
    const winners = latestAccountChanges(events, profileId);
    for (const key of affected) {
      const winner = winners.get(key);
      if (winner) await applyChange(profileId, winner.change);
    }
  }
  if (remote.some(({ type }) => type === "onboarding_completed")) {
    await getLocalDb().preferences.delete([profileId, "learnerProfile"]);
  }
}

async function queue(profileId: string, deviceId: string, changes: Change[]) {
  const db = getLocalDb();
  const event: LocalEvent = {
    id: createUuid(), profileId, device_id: deviceId, ts: new Date().toISOString(),
    type: snapshotType, payload: { v: 1, changes: JSON.parse(JSON.stringify(changes)) },
  };
  await db.events.add(event);
  await db.outbox.add({ profileId, eventId: event.id, createdAt: event.ts });
}

async function save(profileId: string, changes: Change[]) {
  const db = getLocalDb();
  const device = await getDeviceId();
  await db.transaction("rw", db.events, db.outbox, db.preferences, db.notebook, async () => {
    for (const change of changes) await applyChange(profileId, change);
    await queue(profileId, device, changes);
  });
}

export async function saveAccountPreference(profileId: string, key: string, value: unknown) {
  if (!preferenceKeys.test(key)) throw new Error("Unsupported cloud preference");
  await save(profileId, [{ store: "preferences", key, value }]);
}

function notebookChange({ profileId, ...item }: NotebookItem): Change {
  if (!profileId) throw new Error("Notebook profile is required");
  return { store: "notebook", key: item.id, item };
}

export async function saveNotebookItems(profileId: string, items: NotebookItem[]) {
  if (!items.length) return;
  if (items.some((item) => item.profileId !== profileId)) throw new Error("Notebook profile mismatch");
  await save(profileId, items.map(notebookChange));
}

export async function seedLegacyAccountData(profileId: string) {
  const db = getLocalDb();
  const device = await getDeviceId();
  await db.transaction("rw", db.events, db.outbox, db.preferences, db.notebook, async () => {
    const marker = [profileId, "cloud-backfill-v1"] as [string, string];
    if (await db.preferences.get(marker)) return;
    const events = await db.events.where("profileId").equals(profileId).toArray();
    const existing = latestAccountChanges(events, profileId);
    const prefs = await db.preferences.where("profileId").equals(profileId).toArray();
    const notebook = await db.notebook.where("profileId").equals(profileId).toArray();
    const changes: Change[] = [
      ...prefs.filter(({ key }) => preferenceKeys.test(key) && !existing.has(`preferences:${key}`))
        .map(({ key, value }): Change => ({ store: "preferences", key, value })),
      ...notebook.filter(({ id }) => !existing.has(`notebook:${id}`)).map(notebookChange),
    ];
    for (let i = 0; i < changes.length; i += 20) await queue(profileId, device, changes.slice(i, i + 20));
    await db.preferences.put({ profileId, key: marker[1], value: true });
  });
}
