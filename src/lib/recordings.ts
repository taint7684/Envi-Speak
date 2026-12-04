import { createUuid, getDeviceId, getLocalDb } from "@/lib/db";

export async function saveRecording(
  profileId: string,
  sentenceId: string,
  blob: Blob,
  onsetLatencyMs: number | null,
) {
  if (!profileId.trim() || !sentenceId.trim()) {
    throw new Error("A profile and sentence are required to save a recording.");
  }
  if (blob.size === 0) throw new Error("The recording is empty.");
  if (
    onsetLatencyMs !== null &&
    (!Number.isFinite(onsetLatencyMs) || onsetLatencyMs < 0)
  ) {
    throw new RangeError("Onset latency must be a non-negative number.");
  }

  const db = getLocalDb();
  const deviceId = await getDeviceId();
  const id = createUuid();
  const createdAt = new Date().toISOString();
  const eventId = createUuid();

  await db.transaction(
    "rw",
    db.recordings,
    db.events,
    db.outbox,
    async () => {
      await db.recordings.add({
        id,
        profileId,
        sentenceId,
        blob,
        createdAt,
        onsetLatencyMs,
      });
      await db.events.add({
        id: eventId,
        profileId,
        device_id: deviceId,
        ts: createdAt,
        type: "sentence_completed",
        payload: {
          v: 1,
          sentence_id: sentenceId,
          recording_id: id,
          onset_latency_ms: onsetLatencyMs,
        },
      });
      await db.outbox.add({
        profileId,
        eventId,
        createdAt,
      });
    },
  );

  return id;
}

export async function getRecording(id: string) {
  const recording = await getLocalDb().recordings.get(id);
  return recording ?? null;
}
