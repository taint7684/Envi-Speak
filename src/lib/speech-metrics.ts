export class RmsVoiceDetector {
  private cueEndedAt: number | null = null;
  private consecutiveSpeechFrames = 0;
  private detectedLatency: number | null = null;

  constructor(
    private threshold = 0.018,
    private readonly requiredFrames = 3,
  ) {
    if (!Number.isFinite(threshold) || threshold < 0) {
      throw new RangeError("RMS threshold must be a non-negative number.");
    }
    if (!Number.isInteger(requiredFrames) || requiredFrames < 1) {
      throw new RangeError("requiredFrames must be a positive integer.");
    }
  }

  setThreshold(threshold: number): void {
    if (!Number.isFinite(threshold) || threshold < 0) {
      throw new RangeError("RMS threshold must be a non-negative number.");
    }
    this.threshold = threshold;
  }

  markCueEnd(timestampMs: number): void {
    if (!Number.isFinite(timestampMs) || timestampMs < 0) {
      throw new RangeError("Cue end time must be a non-negative number.");
    }
    this.cueEndedAt = timestampMs;
    this.consecutiveSpeechFrames = 0;
    this.detectedLatency = null;
  }

  observe(rms: number, timestampMs: number): number | null {
    if (!Number.isFinite(rms) || rms < 0) {
      throw new RangeError("RMS sample must be a non-negative number.");
    }
    if (!Number.isFinite(timestampMs) || timestampMs < 0) {
      throw new RangeError("Detection time must be a non-negative number.");
    }
    if (this.cueEndedAt === null || this.detectedLatency !== null) return null;

    this.consecutiveSpeechFrames =
      rms >= this.threshold ? this.consecutiveSpeechFrames + 1 : 0;
    if (this.consecutiveSpeechFrames < this.requiredFrames) return null;
    if (timestampMs < this.cueEndedAt) {
      throw new RangeError("Speech detection cannot precede the cue end.");
    }

    this.detectedLatency = Math.round(timestampMs - this.cueEndedAt);
    return this.detectedLatency;
  }
}
