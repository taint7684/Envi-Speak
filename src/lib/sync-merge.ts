import type { LocalEvent } from "@/lib/db";

export interface SyncEventRow {
  id: string;
  device_id: string;
  ts: string;
  type: string;
  payload: Record<string, unknown>;
  sync_seq: string;
}

export function normalizeSyncSequence(value: unknown): string {
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return String(value);
  }
  throw new Error(
    "Sync sequence must be a decimal string or a safe non-negative integer.",
  );
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function isSameEvent(left: LocalEvent, right: SyncEventRow): boolean {
  return (
    left.id === right.id &&
    left.device_id.toLowerCase() === right.device_id.toLowerCase() &&
    Date.parse(left.ts) === Date.parse(right.ts) &&
    left.type === right.type &&
    stableJson(left.payload) === stableJson(right.payload)
  );
}

export function mergeRemoteEvents(
  profileId: string,
  existing: readonly LocalEvent[],
  incoming: readonly SyncEventRow[],
  cursor: string,
): { toAdd: SyncEventRow[]; cursor: string } {
  if (!profileId.trim()) throw new Error("A sync profile is required.");
  if (!/^\d+$/.test(cursor)) {
    throw new Error("Sync cursor must be a non-negative integer string.");
  }

  const known = new Map(existing.map((event) => [event.id, event]));
  const additions: SyncEventRow[] = [];
  let nextCursor = BigInt(cursor);

  for (const event of incoming) {
    if (
      !event.id ||
      !event.device_id ||
      !event.type ||
      !Number.isFinite(Date.parse(event.ts)) ||
      !/^\d+$/.test(event.sync_seq)
    ) {
      throw new Error("Incoming sync event has invalid fields.");
    }

    const sequence = BigInt(event.sync_seq);
    if (sequence > nextCursor) nextCursor = sequence;

    const local = known.get(event.id);
    if (local) {
      if (!isSameEvent(local, event)) {
        throw new Error(
          `Event UUID ${event.id} conflicts with immutable local content.`,
        );
      }
      continue;
    }

    additions.push(event);
    known.set(event.id, {
      ...event,
      profileId,
    });
  }

  return {
    toAdd: additions,
    cursor: nextCursor.toString(),
  };
}
