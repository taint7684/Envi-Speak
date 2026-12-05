import { expect, it } from "vitest";
import { b2Criteria, b2Readiness, type B2Result } from "../src/lib/b2-assessment";

const empty: B2Result = { evidence: {}, checks: [], minutes: "", note: "", vietnameseWords: "" };
const audio = { id: "evidence", elapsed: 120, onset: 2000, pauses: 2 };

it("requires a 2–3 minute monologue and all four rubric checks", () => {
  const value = { ...empty, evidence: { 0: audio }, checks: [true, true, true, true] };
  expect(b2Readiness(b2Criteria[0], value)).toBe(true);
  expect(b2Readiness(b2Criteria[0], { ...value, evidence: { 0: { ...audio, elapsed: 119.9 } } })).toBe(false);
  expect(b2Readiness(b2Criteria[0], { ...value, checks: [true, true, true] })).toBe(false);
});

it("requires a timed interaction, a listener note, and five separate workplace takes", () => {
  const value = { ...empty, minutes: "15", checks: [true, true, true] };
  expect(b2Readiness(b2Criteria[1], value)).toBe(false);
  expect(b2Readiness(b2Criteria[1], { ...value, note: "Partner confirmed." })).toBe(true);
  const work = { ...empty, checks: [true, true, true, true, true], evidence: { 0: audio, 1: audio, 2: audio, 3: audio } };
  expect(b2Readiness(b2Criteria[2], work)).toBe(false);
  expect(b2Readiness(b2Criteria[2], { ...work, evidence: { ...work.evidence, 4: audio } })).toBe(true);
});

it("accepts exact fluency limits and requires measured onsets and an explicit word count", () => {
  const evidence = { 0: audio, 1: audio, 2: { ...audio, elapsed: 600 } };
  const value = { ...empty, evidence, vietnameseWords: "0" };
  expect(b2Readiness(b2Criteria[3], value)).toBe(true);
  expect(b2Readiness(b2Criteria[3], { ...value, vietnameseWords: "" })).toBe(false);
  for (const turn of [{ ...audio, elapsed: 599 }, { ...evidence[2], pauses: 3 }, { ...evidence[2], onset: null }, { ...evidence[2], onset: 2001 }]) {
    expect(b2Readiness(b2Criteria[3], { ...value, evidence: { ...evidence, 2: turn } })).toBe(false);
  }
});

it("keeps intelligibility pending until the listener has confirmed all criteria", () => {
  const value = { ...empty, evidence: { 0: audio }, checks: [true, true, true] };
  expect(b2Readiness(b2Criteria[4], value)).toBe(false);
  expect(b2Readiness(b2Criteria[4], { ...value, note: "Main point repeated on first listen." })).toBe(true);
});
