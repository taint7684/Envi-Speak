import curriculumData from "../../docs/curriculum_P1.json";
import { mockSentences, type Sentence } from "./content";

export interface DayPlanStats {
  completedSentenceIds: readonly string[];
  knownWords?: number;
  minutesSpoken?: number;
}

export interface DayPlanProfile {
  interests: readonly string[];
  role: "IT" | "BA" | null;
  dailyMinutes?: 10 | 15 | 30 | 60 | 90 | 120 | 180;
}

export interface DayPlan {
  dayIndex: number;
  weekIndex: number;
  phaseId: string;
  phaseTitle: string;
  topicId: number;
  topicTitle: string;
  round: number;
  layer: "L1" | "L2" | "L3";
  chunk: string;
  turnDurationSeconds: { min: number; max: number };
  itBaTargetPct: number;
  dailyMinutes: 10 | 15 | 30 | 60 | 90 | 120 | 180;
  estimatedNewWordTarget: number;
  interestMatched: boolean;
  roleFocus: string | null;
  nextSentence: Sentence | null;
  contentLabel: "[MOCK]" | null;
}

type Layer = DayPlan["layer"];

export const curriculumTopics = curriculumData.topics;

function chooseLayer(
  weights: Record<Layer, number>,
  offset: number,
): Layer {
  const layers: Layer[] = ["L1", "L2", "L3"];
  const current: Record<Layer, number> = { L1: 0, L2: 0, L3: 0 };
  let selected: Layer = "L1";

  for (let day = 0; day <= offset; day += 1) {
    for (const layer of layers) current[layer] += weights[layer];
    selected = layers.reduce((best, layer) =>
      current[layer] > current[best] ? layer : best,
    );
    current[selected] -= 100;
  }

  return selected;
}

export function getDayPlan(
  dayIndex: number,
  userStats: DayPlanStats,
  userProfile: DayPlanProfile,
  sentences: readonly Sentence[] = mockSentences,
): DayPlan {
  if (!Number.isInteger(dayIndex) || dayIndex < 1 || dayIndex > 180) {
    throw new RangeError("dayIndex must be an integer from 1 to 180.");
  }

  const weekIndex = Math.floor((dayIndex - 1) / curriculumData.daysPerWeek) + 1;
  const week = curriculumData.weeks.find(
    (candidate) => candidate.weekIndex === weekIndex,
  );
  const phase = curriculumData.phases.find(
    (candidate) =>
      candidate.startDay <= dayIndex && dayIndex <= candidate.endDay,
  );

  if (!week || !phase) {
    throw new Error(`Curriculum is missing day ${dayIndex}.`);
  }

  const topic = curriculumData.topics.find(
    (candidate) => candidate.id === week.topicId,
  );

  if (!topic) {
    throw new Error(`Curriculum is missing topic ${week.topicId}.`);
  }

  const layer = chooseLayer(
    phase.layerWeightsPct,
    dayIndex - phase.startDay,
  );
  const completed = new Set(userStats.completedSentenceIds);
  const matchingSentences = sentences
    .filter(
      (sentence) =>
        sentence.topic === topic.id && sentence.round === week.round,
    )
    .sort((left, right) => left.id.localeCompare(right.id));
  const layerMatches = matchingSentences.filter(
    (sentence) => sentence.layer === layer,
  );
  const candidates = layerMatches.length > 0 ? layerMatches : matchingSentences;
  const nextSentence =
    candidates.find((sentence) => !completed.has(sentence.id)) ??
    sentences.find((sentence) => !completed.has(sentence.id)) ??
    candidates[0] ??
    null;

  return {
    dayIndex,
    weekIndex,
    phaseId: phase.id,
    phaseTitle: phase.title,
    topicId: topic.id,
    topicTitle: topic.title,
    round: week.round,
    layer,
    chunk: week.chunks[0],
    turnDurationSeconds: phase.turnDurationSeconds,
    itBaTargetPct: phase.itBaTargetPct,
    dailyMinutes: userProfile.dailyMinutes ?? 30,
    estimatedNewWordTarget: Math.ceil(
      Math.max(0, 3000 - (userStats.knownWords ?? 0)) / 165,
    ),
    interestMatched: userProfile.interests.includes(topic.title),
    roleFocus:
      userProfile.role && week.round === 2 ? topic.round2Focus : null,
    nextSentence,
    contentLabel: sentences.every((sentence) => sentence.label === "[MOCK]") ? "[MOCK]" : null,
  };
}
