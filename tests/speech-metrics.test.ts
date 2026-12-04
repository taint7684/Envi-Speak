import { describe, expect, it } from "vitest";
import { RmsVoiceDetector } from "../src/lib/speech-metrics";

describe("RmsVoiceDetector", () => {
  it("measures from cue end to the first confirmed voice frame", () => {
    const detector = new RmsVoiceDetector(0.02, 3);
    detector.markCueEnd(1000);

    expect(detector.observe(0.01, 1200)).toBeNull();
    expect(detector.observe(0.03, 1300)).toBeNull();
    expect(detector.observe(0.03, 1320)).toBeNull();
    expect(detector.observe(0.03, 1367)).toBe(367);
    expect(detector.observe(0.04, 1500)).toBeNull();
  });

  it("ignores voice-like energy before the cue ends and resets on silence", () => {
    const detector = new RmsVoiceDetector(0.02, 2);

    expect(detector.observe(0.1, 100)).toBeNull();
    detector.markCueEnd(200);
    expect(detector.observe(0.03, 250)).toBeNull();
    expect(detector.observe(0.01, 270)).toBeNull();
    expect(detector.observe(0.03, 300)).toBeNull();
    expect(detector.observe(0.03, 450)).toBe(250);
  });
});
