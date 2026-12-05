import source from "../../data/speaking_topics.json";

export const speakingLevels = [
  { label: "A2", description: "Use short sentences and familiar words." },
  { label: "B1", description: "Connect ideas with reasons and a concrete example." },
  { label: "B2", description: "Consider another view or constraint and defend a choice." },
] as const;

export const speakingTopics = source;
