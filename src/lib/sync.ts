import {
  getLocalDb,
  GUEST_PROFILE_ID,
  type LocalEvent,
  type OutboxItem,
} from "@/lib/db";
import { getSupabaseClient } from "@/lib/supabase";
import { mergeRemoteEvents } from "@/lib/sync-merge";

const PAGE_SIZE = 100;

interface RemoteEvent {
  id: string;
  device_id: string;
  ts: string;
  type: string;
  payload: Record<string, unknown>;
  sync_seq: string;
}

export interface SyncResult {
  status: "synced" | "offline" | "signed_out";
  pushed: number;
  pulled: number;
  cursor: string;
}

const syncOperations = new Map<string, Promise<SyncResult>>();

function stableJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value).sort(([left], [right]) =>
      left.localeCompare(right),
    );
    return `{${entries
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function sameEventContent(left: LocalEvent, right: RemoteEvent): boolean {
  return (
    left.id === right.id &&
    left.device_id.toLowerCase() === right.device_id.toLowerCase() &&
    Date.parse(left.ts) === Date.parse(right.ts) &&
    left.type === right.type &&
    stableJson(left.payload) === stableJson(right.payload)
  );
}

function parseRemoteEvent(value: unknown): RemoteEvent {
  if (!value || typeof value !== "object") {
    throw new Error("Supabase returned an invalid event.");
  }
  const event = value as Record<string, unknown>;
  if (
    typeof event.id !== "string" ||
    typeof event.device_id !== "string" ||
    typeof event.ts !== "string" ||
    !Number.isFinite(Date.parse(event.ts)) ||
    typeof event.type !== "string" ||
    !event.payload ||
    typeof event.payload !== "object" ||
    Array.isArray(event.payload) ||
    typeof event.sync_seq !== "string" ||
    !/^\d+$/.test(event.sync_seq)
  ) {
    throw new Error("Supabase returned an event with invalid fields.");
  }

  return {
    id: event.id,
    device_id: event.device_id,
    ts: event.ts,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
    sync_seq: event.sync_seq,
  };
}

export async function importGuestEvents(profileId: string): Promise<number> {
  if (!profileId.trim() || profileId === GUEST_PROFILE_ID) {
    throw new Error("A signed-in account profile is required.");
  }

  const db = getLocalDb();
  return db.transaction("rw", db.events, db.outbox, async () => {
    const guestEvents = await db.events
      .where("profileId")
      .equals(GUEST_PROFILE_ID)
      .toArray();
    let imported = 0;

    for (const guestEvent of guestEvents) {
      const key: [string, string] = [profileId, guestEvent.id];
      const existing = await db.events.get(key);
      if (existing) {
        if (
          existing.device_id !== guestEvent.device_id ||
          existing.ts !== guestEvent.ts ||
          existing.type !== guestEvent.type ||
          stableJson(existing.payload) !== stableJson(guestEvent.payload)
        ) {
          throw new Error(
            `Local event UUID ${guestEvent.id} conflicts with the signed-in profile.`,
          );
        }
        continue;
      }

      const accountEvent = { ...guestEvent, profileId };
      await db.events.add(accountEvent);
      await db.outbox.put({
        profileId,
        eventId: accountEvent.id,
        createdAt: accountEvent.ts,
      });
      imported += 1;
    }

    return imported;
  });
}

async function readCursor(profileId: string): Promise<string> {
  const state = await getLocalDb().syncStates.get(profileId);
  return state?.cursor ?? "0";
}

async function pushOutbox(
  profileId: string,
): Promise<number> {
  const db = getLocalDb();
  let pushed = 0;

  while (true) {
    const outboxBatch: OutboxItem[] = await db.outbox
      .where("profileId")
      .equals(profileId)
      .limit(PAGE_SIZE)
      .toArray();
    if (outboxBatch.length === 0) break;

    const localEvents: LocalEvent[] = [];
    for (const outboxItem of outboxBatch) {
      const event = await db.events.get([
        profileId,
        outboxItem.eventId,
      ]);
      if (!event) {
        throw new Error(
          `Outbox event ${outboxItem.eventId} is missing from local storage.`,
        );
      }
      localEvents.push(event);
    }

    const client = getSupabaseClient();
    const { error: pushError } = await client
      .from("events")
      .upsert(
        localEvents.map(({ id, device_id, ts, type, payload }) => ({
          id,
          device_id,
          ts,
          type,
          payload,
        })),
        { onConflict: "user_id,id", ignoreDuplicates: true },
      );
    if (pushError) {
      throw new Error(`Supabase event push failed: ${pushError.message}`);
    }

    const eventIds = localEvents.map((event) => event.id);
    const { data: confirmedRows, error: confirmError } = await client
      .from("events")
      .select("id,device_id,ts,type,payload,sync_seq")
      .in("id", eventIds);
    if (confirmError) {
      throw new Error(`Supabase event confirmation failed: ${confirmError.message}`);
    }

    const confirmed = new Map(
      (confirmedRows ?? []).map((row: unknown) => {
        const event = parseRemoteEvent(row);
        return [event.id, event] as const;
      }),
    );
    const acknowledgedAt = new Set<string>();

    for (const localEvent of localEvents) {
      const remoteEvent = confirmed.get(localEvent.id);
      if (!remoteEvent) {
        throw new Error(`Supabase did not confirm event ${localEvent.id}.`);
      }
      if (!sameEventContent(localEvent, remoteEvent)) {
        throw new Error(
          `Supabase event UUID ${localEvent.id} has conflicting immutable content.`,
        );
      }
      acknowledgedAt.add(remoteEvent.id);
    }

    await db.transaction("rw", db.outbox, async () => {
      for (const eventId of acknowledgedAt) {
        await db.outbox.delete([profileId, eventId]);
        pushed += 1;
      }
    });
  }

  return pushed;
}

async function pullPages(profileId: string): Promise<{
  pulled: number;
  cursor: string;
}> {
  const db = getLocalDb();
  const client = getSupabaseClient();
  let cursor = await readCursor(profileId);
  let pulled = 0;

  while (true) {
    const { data, error } = await client
      .from("events")
      .select("id,device_id,ts,type,payload,sync_seq")
      .gt("sync_seq", cursor)
      .order("sync_seq", { ascending: true })
      .limit(PAGE_SIZE);

    if (error) {
      throw new Error(`Supabase event pull failed: ${error.message}`);
    }

    const page = (data ?? []).map(parseRemoteEvent);
    if (page.length === 0) break;

    const existing = await db.events
      .where("profileId")
      .equals(profileId)
      .toArray();
    const merged = mergeRemoteEvents(profileId, existing, page, cursor);

    await db.transaction(
      "rw",
      db.events,
      db.outbox,
      db.syncStates,
      async () => {
        for (const remoteEvent of merged.toAdd) {
          await db.events.add({
            profileId,
            id: remoteEvent.id,
            device_id: remoteEvent.device_id,
            ts: remoteEvent.ts,
            type: remoteEvent.type,
            payload: remoteEvent.payload,
          });
        }

        await db.syncStates.put({
          profileId,
          cursor: merged.cursor,
          lastSyncedAt: new Date().toISOString(),
        });
      },
    );

    pulled += merged.toAdd.length;
    cursor = merged.cursor;
    if (page.length < PAGE_SIZE) break;
  }

  return { pulled, cursor };
}

async function runSync(profileId: string): Promise<SyncResult> {
  if (!navigator.onLine) {
    return {
      status: "offline",
      pushed: 0,
      pulled: 0,
      cursor: await readCursor(profileId),
    };
  }

  const client = getSupabaseClient();
  const { data, error } = await client.auth.getSession();
  if (error) throw new Error(`Supabase session check failed: ${error.message}`);

  const userId = data.session?.user.id;
  if (!userId) {
    return {
      status: "signed_out",
      pushed: 0,
      pulled: 0,
      cursor: await readCursor(profileId),
    };
  }
  if (userId !== profileId) {
    throw new Error("The active Supabase account does not match the sync profile.");
  }

  const pushed = await pushOutbox(profileId);
  const pulled = await pullPages(profileId);
  return {
    status: "synced",
    pushed,
    pulled: pulled.pulled,
    cursor: pulled.cursor,
  };
}

export function syncAccount(profileId: string): Promise<SyncResult> {
  const existing = syncOperations.get(profileId);
  if (existing) return existing;

  const operation = runSync(profileId).finally(() => {
    syncOperations.delete(profileId);
  });
  syncOperations.set(profileId, operation);
  return operation;
}

export async function syncSignedInAccount(): Promise<SyncResult | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  const client = getSupabaseClient();
  const { data, error } = await client.auth.getSession();
  if (error) throw new Error(`Supabase session check failed: ${error.message}`);
  const userId = data.session?.user.id;
  if (!userId) return null;
  return syncAccount(userId);
}
