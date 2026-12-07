import type { LocalEvent } from "@/lib/db";
import { studyDate } from "./north-star";

export const DEFAULT_DAILY_NEW_PHRASES = 10;
export const PHRASE_MILESTONE_INTERVAL = 50;
export const PHRASE_MILESTONE_TEST_SIZE = 10;
export const PHRASE_MILESTONE_PASS_SCORE = 8;
export const TOTAL_PHRASE_COUNT = 1000;

export interface PhraseCandidate {
  id: string;
  en: string;
  vi_hint: string;
}

export interface PhraseMilestoneResult {
  id: string;
  milestone: number;
  questionIds: string[];
  firstTryCorrect: number;
  meanOnsetMs: number | null;
  passed: boolean;
  completedAt: string;
}

export function getKnownPhraseCount(
  reviews: readonly { latestRating: number }[],
): number {
  return reviews.filter(({ latestRating }) => latestRating >= 3).length;
}

export function getNewPhrasesLearnedToday(
  reviews: readonly { reviewCount: number; lastReviewedAt: string }[],
  now = new Date(),
): number {
  const today = studyDate(now.getTime());
  return reviews.filter(({ reviewCount, lastReviewedAt }) => {
    const reviewedAt = Date.parse(lastReviewedAt);
    return reviewCount === 1 &&
      Number.isFinite(reviewedAt) &&
      studyDate(reviewedAt) === today;
  }).length;
}

export function getNextPhraseMilestone(
  knownCount: number,
  passedMilestones: ReadonlySet<number>,
): number | null {
  if (!Number.isInteger(knownCount) || knownCount < 0 || knownCount > TOTAL_PHRASE_COUNT) {
    throw new RangeError("Known phrase count must be between 0 and 1000.");
  }

  for (
    let milestone = PHRASE_MILESTONE_INTERVAL;
    milestone <= TOTAL_PHRASE_COUNT;
    milestone += PHRASE_MILESTONE_INTERVAL
  ) {
    if (knownCount < milestone || !passedMilestones.has(milestone)) {
      return milestone;
    }
  }

  return null;
}

export function pickRandomKnownPhrases<T extends PhraseCandidate>(
  phrases: readonly T[],
  count = PHRASE_MILESTONE_TEST_SIZE,
  random: () => number = Math.random,
): T[] {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("Phrase sample size must be a positive integer.");
  }

  const candidates = [...new Map(phrases.map((phrase) => [phrase.id, phrase])).values()];
  if (candidates.length < count) {
    throw new RangeError("There are not enough known phrases for this test.");
  }

  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new RangeError("Random values must be between 0 and 1.");
    }
    const swapIndex = Math.floor(value * (index + 1));
    [candidates[index], candidates[swapIndex]] = [candidates[swapIndex], candidates[index]];
  }

  return candidates.slice(0, count);
}

export function normalizeSpokenPhrase(value: string): string {
  return value
    .normalize("NFC")
    .toLocaleLowerCase("en-US")
    .replace(/[’‘]/gu, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

export function matchesSpokenPhrase(expected: string, transcript: string): boolean {
  const normalizedExpected = normalizeSpokenPhrase(expected);
  return normalizedExpected.length > 0 && normalizedExpected === normalizeSpokenPhrase(transcript);
}

export function parsePhraseMilestoneResult(
  event: LocalEvent,
): PhraseMilestoneResult | null {
  if (event.type !== "phrase_milestone_test") return null;
  const payload = event.payload;
  const questionIds = payload.question_ids;
  const firstTryCorrect = payload.first_try_correct;
  const meanOnsetMs = payload.mean_onset_ms;
  const milestone = payload.milestone;
  const passed = payload.passed;

  if (
    payload.v !== 1 ||
    typeof milestone !== "number" ||
    !Number.isInteger(milestone) ||
    milestone < PHRASE_MILESTONE_INTERVAL ||
    milestone > TOTAL_PHRASE_COUNT ||
    milestone % PHRASE_MILESTONE_INTERVAL !== 0 ||
    payload.question_count !== PHRASE_MILESTONE_TEST_SIZE ||
    !Array.isArray(questionIds) ||
    questionIds.length !== PHRASE_MILESTONE_TEST_SIZE ||
    !questionIds.every((id) => typeof id === "string" && id.trim().length > 0) ||
    new Set(questionIds).size !== questionIds.length ||
    typeof firstTryCorrect !== "number" ||
    !Number.isInteger(firstTryCorrect) ||
    firstTryCorrect < 0 ||
    firstTryCorrect > PHRASE_MILESTONE_TEST_SIZE ||
    (meanOnsetMs !== null &&
      (typeof meanOnsetMs !== "number" || !Number.isFinite(meanOnsetMs) || meanOnsetMs < 0)) ||
    typeof passed !== "boolean" ||
    passed !== (firstTryCorrect >= PHRASE_MILESTONE_PASS_SCORE) ||
    !Number.isFinite(Date.parse(event.ts))
  ) {
    throw new Error(`Phrase milestone event ${event.id} has invalid fields.`);
  }

  return {
    id: event.id,
    milestone,
    questionIds,
    firstTryCorrect,
    meanOnsetMs,
    passed,
    completedAt: event.ts,
  };
}
