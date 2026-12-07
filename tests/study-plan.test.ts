import { describe, expect, it } from "vitest";
import { createStudyPlan } from "../src/lib/study-plan";

describe("daily study plan", () => {
  it("builds a one-hour plan with practice and a short break", () => {
    const plan = createStudyPlan(60);

    expect(plan.totalMinutes).toBe(60);
    expect(plan.focusMinutes).toBe(55);
    expect(plan.breakMinutes).toBe(5);
    expect(plan.blocks.reduce((sum, block) => sum + block.durationMinutes, 0)).toBe(60);
    expect(plan.blocks.some((block) => block.kind === "break")).toBe(true);
  });

  it("builds an exact three-hour schedule with speaking and all core skill areas", () => {
    const plan = createStudyPlan(180);
    const studyBlocks = plan.blocks.filter((block) => block.kind === "study");

    expect(plan.totalMinutes).toBe(180);
    expect(plan.focusMinutes).toBe(165);
    expect(plan.breakMinutes).toBe(15);
    expect(plan.blocks.reduce((sum, block) => sum + block.durationMinutes, 0)).toBe(180);
    expect(studyBlocks.flatMap((block) => block.links).some(({ href }) => href === "/spoken-grammar")).toBe(true);
    expect(studyBlocks.flatMap((block) => block.links).some(({ href }) => href === "/ai-speaking")).toBe(true);
    expect(studyBlocks.flatMap((block) => block.links).some(({ href }) => href === "/reading")).toBe(false);
    expect(studyBlocks.flatMap((block) => block.links).some(({ href }) => href === "/conversation")).toBe(true);
  });

  it("rejects durations outside its supported range", () => {
    expect(() => createStudyPlan(0)).toThrow(RangeError);
    expect(() => createStudyPlan(481)).toThrow(RangeError);
  });
});
