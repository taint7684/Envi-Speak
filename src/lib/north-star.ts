type MetricsEvent = { ts: string; type: string; payload: Record<string, unknown> };
const day = 86_400_000;
const vietnamStudyOffset = 4 * 3_600_000; // UTC+7 with a 03:00 study-day boundary.

export function studyDate(value: number) {
  return Math.floor((value + vietnamStudyOffset) / day);
}

function numeric(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

export function northStar(events: readonly MetricsEvent[], now = Date.now()) {
  const today = studyDate(now);
  const monday = today - ((today + 3) % 7 + 7) % 7;
  const speakingDays = new Map<number, number>();
  const analysis = new Map(events.filter((event) => event.type === "speech_analysis")
    .map(({ payload }) => [payload.recording_id, payload]));
  const latency = new Map<string, number[]>();
  let totalSeconds = 0;
  let weekSeconds = 0;
  let longest: number | null = null;
  let realWorld = 0;
  let freeWordCount = 0;
  let freeMeasuredSeconds = 0;
  let xpExtra = 0;
  let estimatedVietnamese: number | null = null;
  let lifelines = 0;
  let thisWeekLifelines = 0;
  let lastWeekLifelines = 0;
  let weekPauseCount: number | null = null;
  for (const { ts, type, payload } of events) {
    const timestamp = Date.parse(ts);
    if (!Number.isFinite(timestamp) || timestamp > now) continue;
    const date = studyDate(timestamp);
    if (type === "real_world_completed") { realWorld += 1; xpExtra += 20; }
    if (type === "mirror_completed") xpExtra += 30;
    if (type === "lifeline_used") {
      lifelines += 1;
      if (date >= monday) thisWeekLifelines += 1;
      else if (date >= monday - 7) lastWeekLifelines += 1;
    }
    if (type === "retry_started") xpExtra += 5;
    if (type !== "practice_recorded" && type !== "sentence_completed" && type !== "reading_completed") continue;
    const seconds = numeric(payload.speech_seconds) ?? 0;
    totalSeconds += seconds;
    if (date >= monday) weekSeconds += seconds;
    const pauses = numeric(payload.pauses_over_3s);
    if (date >= monday && pauses !== null) weekPauseCount = (weekPauseCount ?? 0) + pauses;
    speakingDays.set(date, (speakingDays.get(date) ?? 0) + seconds);
    const layer = typeof payload.layer === "string" ? payload.layer : "Chung";
    const onset = numeric(payload.onset_latency_ms);
    if (onset !== null) {
      const values = latency.get(layer) ?? [];
      values.push(onset);
      latency.set(layer, values);
    }
    const uninterrupted = numeric(payload.longest_speech_seconds);
    if (uninterrupted !== null) longest = Math.max(longest ?? 0, uninterrupted);
    const extra = analysis.get(payload.recording_id);
    const count = numeric(extra?.word_count);
    if (payload.module === "conversation-free" && count !== null && seconds > 0) {
      freeWordCount += count;
      freeMeasuredSeconds += seconds;
    }
    const vietnamese = numeric(extra?.vi_segments);
    if (vietnamese !== null) estimatedVietnamese = (estimatedVietnamese ?? 0) + vietnamese;
  }
  const completed = new Set([...speakingDays].filter(([, seconds]) => seconds >= 180).map(([date]) => date));
  let streak = 0;
  for (let date = completed.has(today) ? today : today - 1; completed.has(date); date -= 1) streak += 1;
  return {
    totalSeconds, weekSeconds, todaySeconds: speakingDays.get(today) ?? 0, longest, realWorld, streak,
    xp: Math.floor(totalSeconds / 10) + completed.size * 100 + xpExtra,
    dayIndex: Math.min(180, 1 + [...completed].filter((date) => date < today).length),
    latency: [...latency].map(([layer, values]) => ({ layer, ms: Math.round(values.reduce((a, b) => a + b, 0) / values.length) })),
    freeWpm: freeMeasuredSeconds ? Math.round(freeWordCount * 60 / freeMeasuredSeconds) : null,
    estimatedVietnamese, lifelines, thisWeekLifelines, lastWeekLifelines, weekPauseCount,
    weekLifelinesPerTenMinutes: weekSeconds < 600 ? null : Math.round(thisWeekLifelines * 6000 / weekSeconds) / 10,
  };
}
