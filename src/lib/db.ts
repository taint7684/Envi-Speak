import Dexie, { type Table } from "dexie";
import type { Rating } from "@/lib/replay";
import { fetchVocabulary, vocabularyRevision, type VocabularyEntry } from "@/lib/vocabulary";
import { fetchSourceCatalog, generatedSentences, isCompleteSourceCatalog, isSourceSentence, type Sentence } from "@/lib/content";

export const GUEST_PROFILE_ID = "guest";

export interface LocalEvent {
  id: string;
  profileId: string;
  device_id: string;
  ts: string;
  type: string;
  payload: Record<string, unknown>;
}

export interface OutboxItem {
  profileId: string;
  eventId: string;
  createdAt: string;
}

export interface SyncState {
  profileId: string;
  cursor: string;
  lastSyncedAt: string | null;
}

export interface LocalPreference {
  profileId: string;
  key: string;
  value: unknown;
}

export interface LocalRecording {
  id: string;
  profileId: string;
  sentenceId: string;
  blob: Blob;
  createdAt: string;
  onsetLatencyMs: number | null;
}

export interface YouTubeClipSegment {
  id: string;
  start: number;
  end: number;
  text?: string;
  hard?: boolean;
}

export interface YouTubeClip {
  id: string;
  profileId: string;
  videoId: string;
  url: string;
  title: string;
  author: string;
  thumbnail: string;
  tags: string[];
  level: string;
  segments: YouTubeClipSegment[];
  transcript?: string;
  createdAt: string;
  lastPracticedAt: string | null;
}

export interface NotebookItem {
  id: string;
  profileId: string;
  kind: "vocab" | "error";
  content: string;
  meaning?: string;
  sourceSentence?: string;
  sourceQuestion?: string;
  topic?: string;
  status: "new" | "review" | "known";
  createdAt: string;
  updatedAt: string;
  reviewCount: number;
}

class EnviDatabase extends Dexie {
  events!: Table<LocalEvent, [string, string]>;
  outbox!: Table<OutboxItem, [string, string]>;
  syncStates!: Table<SyncState, string>;
  preferences!: Table<LocalPreference, [string, string]>;
  recordings!: Table<LocalRecording, string>;
  notebook!: Table<NotebookItem, string>;
  sentences!: Table<Sentence, string>;
  vocabulary!: Table<VocabularyEntry, string>;
  youtubeClips!: Table<YouTubeClip, string>;

  constructor() {
    super("envi-speak");
    this.version(1).stores({
      events: "[profileId+id], profileId, ts, device_id, type",
      outbox: "[profileId+eventId], profileId, createdAt",
      syncStates: "&profileId",
      preferences: "[profileId+key], profileId, key",
      recordings: "&id, profileId, createdAt, sentenceId",
    });
    this.version(2).stores({ sentences: "&id, topic" });
    this.version(3).stores({ vocabulary: "&id" });
    this.version(4).stores({ notebook: "&id, profileId, kind, status, updatedAt" });
    this.version(5).stores({ youtubeClips: "&id, profileId, lastPracticedAt" });
  }
}

let catalogLoad: Promise<Sentence[]> | undefined;

async function loadSentenceCatalog(): Promise<Sentence[]> {
  const db = getLocalDb();
  const saved = await db.sentences.toArray();
  const cachedSource = saved.filter(isSourceSentence);
  const hasSource = isCompleteSourceCatalog(cachedSource);
  const source = hasSource ? cachedSource : await fetchSourceCatalog().catch(() => {
    // The public bank remains usable when a private source is unavailable.
    return [];
  });
  const catalog = [...source, ...generatedSentences];
  if (saved.length !== catalog.length || saved.some((row, i) =>
    row.id !== catalog[i].id || row.en !== catalog[i].en || row.origin !== catalog[i].origin ||
    row.cue_en !== catalog[i].cue_en || row.vi_hint !== catalog[i].vi_hint)) {
    await db.transaction("rw", db.sentences, async () => {
      await db.sentences.clear();
      await db.sentences.bulkAdd(catalog);
    });
  }
  return catalog;
}

export function getLocalSentences(): Promise<Sentence[]> {
  catalogLoad ??= loadSentenceCatalog().finally(() => { catalogLoad = undefined; });
  return catalogLoad;
}

let vocabularyLoad: Promise<VocabularyEntry[]> | undefined;

async function loadLocalVocabulary() {
  const db = getLocalDb();
  const key: [string, string] = ["catalog", "ngsl"];
  const [saved, revision] = await Promise.all([db.vocabulary.toArray(), db.preferences.get(key)]);
  if (saved.length && revision?.value === vocabularyRevision) return saved;

  try {
    const rows = await fetchVocabulary();
    await db.transaction("rw", db.vocabulary, db.preferences, async () => {
      await db.vocabulary.clear();
      await db.vocabulary.bulkAdd(rows);
      await db.preferences.put({ profileId: key[0], key: key[1], value: vocabularyRevision });
    });
    return rows;
  } catch (error) {
    if (saved.length) return saved;
    throw error;
  }
}

export function getLocalVocabulary(): Promise<VocabularyEntry[]> {
  vocabularyLoad ??= loadLocalVocabulary().finally(() => { vocabularyLoad = undefined; });
  return vocabularyLoad;
}

let clipsLoad: Promise<YouTubeClip[]> | undefined;

async function loadClips(profileId: string): Promise<YouTubeClip[]> {
  const db = getLocalDb();
  return db.youtubeClips.where("profileId").equals(profileId).toArray();
}

export function getLocalClips(profileId: string): Promise<YouTubeClip[]> {
  clipsLoad ??= loadClips(profileId).finally(() => { clipsLoad = undefined; });
  return clipsLoad;
}

export async function saveClip(clip: YouTubeClip): Promise<void> {
  const db = getLocalDb();
  await db.transaction("rw", db.youtubeClips, async () => {
    await db.youtubeClips.put(clip);
  });
  clipsLoad = undefined;
}

export async function deleteClip(clipId: string): Promise<void> {
  const db = getLocalDb();
  await db.youtubeClips.delete(clipId);
  clipsLoad = undefined;
}

let database: EnviDatabase | undefined;

export function getLocalDb(): EnviDatabase {
  if (typeof indexedDB === "undefined") {
    throw new Error("IndexedDB is unavailable in this browser.");
  }
  database ??= new EnviDatabase();
  return database;
}

export function createUuid(): string {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) {
    throw new Error("Secure random UUID generation is unavailable.");
  }

  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10).join(""),
  ].join("-");
}

export async function getDeviceId(): Promise<string> {
  const db = getLocalDb();

  return db.transaction("rw", db.preferences, async () => {
    const stored = await db.preferences.get(["device", "deviceId"]);
    if (typeof stored?.value === "string") return stored.value;

    const deviceId = createUuid();
    await db.preferences.put({
      profileId: "device",
      key: "deviceId",
      value: deviceId,
    });
    return deviceId;
  });
}

export async function appendReviewEvent(
  profileId: string,
  sentenceId: string,
  rating: Rating,
  clearPreference?: string,
): Promise<LocalEvent> {
  if (!sentenceId.trim()) throw new Error("sentenceId must not be empty.");
  if (![1, 2, 3, 4].includes(rating)) {
    throw new RangeError("rating must be from 1 to 4.");
  }

  const db = getLocalDb();
  const deviceId = await getDeviceId();
  const event: LocalEvent = {
    id: createUuid(),
    profileId,
    device_id: deviceId,
    ts: new Date().toISOString(),
    type: "review_rated",
    payload: { v: 1, sentence_id: sentenceId, rating },
  };

  await db.transaction("rw", db.events, db.outbox, db.preferences, async () => {
    await db.events.add(event);
    await db.outbox.add({
      profileId,
      eventId: event.id,
      createdAt: event.ts,
    });
    if (clearPreference) await db.preferences.delete([profileId, clearPreference]);
  });

  return event;
}

export async function appendEvent(
  profileId: string,
  type: string,
  payload: Record<string, unknown>,
): Promise<LocalEvent> {
  if (!profileId.trim() || !type.trim()) {
    throw new Error("profileId and event type are required.");
  }

  const db = getLocalDb();
  const deviceId = await getDeviceId();
  const event: LocalEvent = {
    id: createUuid(),
    profileId,
    device_id: deviceId,
    ts: new Date().toISOString(),
    type,
    payload,
  };

  await db.transaction("rw", db.events, db.outbox, async () => {
    await db.events.add(event);
    await db.outbox.add({
      profileId,
      eventId: event.id,
      createdAt: event.ts,
    });
  });

  return event;
}
