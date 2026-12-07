export const monologueTopics = [
  "working from home", "a useful phone habit", "free public Wi-Fi", "learning with AI", "sharing housework",
  "walking to work", "a four-day working week", "learning from mistakes", "saving money for travel",
  "starting work early", "joining a sports club", "cooking for friends", "taking breaks during work",
  "learning a new skill as an adult", "making meetings shorter", "using a paper or digital plan",
  "buying used items", "meeting new people at work", "learning with a partner", "keeping work and home separate",
  "living close to family", "sharing updates in writing", "spending less time online", "trying a new hobby",
  "using public transport", "helping a new team member", "visiting a new place alone", "asking for feedback",
  "choosing one goal at a time", "repairing things before buying new ones",
];

export const workplaceTasks = [
  { label: "Báo cáo tiến độ", role: "team lead", instruction: "Give a short progress update. Finish with a date.", framework: ["Status", "Work completed", "Blocker", "Next step", "Due date"], phrase: "The next step is to…", scenes: [
    "The order form is ready but a test account is missing.", "Two pages are ready and the last one needs a review.",
    "An email change works but the team has not tested it on a phone.", "The report runs but some sales numbers are missing.",
    "The new button is ready and the text still needs approval.", "The old form has been copied but some fields need to change.",
    "The demo plan is written but the meeting time has changed.", "The team has reviewed a guide but a photo is still missing.",
    "The new search works for names but fails for some order numbers.", "The first test is done and the next test needs real examples.",
  ] },
  { label: "Hỏi sâu yêu cầu", role: "client", instruction: "Ask questions to clarify the need and confirm priorities.", framework: ["Open question", "Clarification", "Example or exception", "Recap", "Priority"], phrase: "Could you walk me through an example?", scenes: [
    "The client wants the new report to be easier to read.", "A store manager wants staff to find returns faster.",
    "Visitors need to book a time without calling the office.", "The support team wants fewer repeated messages.",
    "Sales wants one page for all new orders.", "The client asks for a simple weekly email.",
    "Managers want a warning when an order is late.", "A driver needs to see changes before leaving the store.",
    "The customer wants to change a delivery address.", "A new employee wants clear steps for asking for time off.",
  ] },
  { label: "Chốt ý khách hàng", role: "customer", instruction: "Read back what you heard and confirm the next action.", framework: ["Repeat the need", "Confirm understanding", "Open point", "Next action"], phrase: "Let me check that I understood you correctly.", scenes: [
    "The sales team needs a report by Friday, with weekly totals by area.", "The manager wants a daily message when stock is low.",
    "The customer needs an email after every order, with the order number.", "The client needs a checklist on the first screen for new staff.",
    "The store wants a return page for online orders only.", "The team needs to view open tasks by date and owner.",
    "The client wants to keep the old report until next month.", "Support needs a search by phone number and family name.",
    "The customer asks for a copy of the form before making it public.", "The team needs two versions of the guide, one for staff and one for customers.",
  ] },
  { label: "Phản biện lịch sự", role: "colleague", instruction: "Acknowledge the idea, explain the concern and suggest an alternative.", framework: ["Acknowledge", "Concern", "Alternative", "Keep the relationship"], phrase: "I see the benefit. My concern is…", scenes: [
    "A colleague wants to add a feature the day before the demo.", "Your team wants to skip the last test to finish early.",
    "A partner wants to send a report before you check the numbers.", "A manager asks you to agree to a date before the team reviews the work.",
    "Someone wants to make a long form longer by adding five questions.", "A colleague wants every team to change its process on the same day.",
    "A partner asks you to share a draft with all customers.", "Your teammate suggests removing a useful step in the order process.",
    "Someone wants to stop supporting the old option today.", "A colleague asks for another meeting instead of sharing a short update.",
  ] },
  { label: "Giải thích luồng và rủi ro", role: "non-technical stakeholder", instruction: "Use plain English to explain the flow and a way to reduce risk.", framework: ["Big picture", "Simple steps", "Risk", "Impact", "Mitigation"], phrase: "Think of it like…", scenes: [
    "Follow an online order from buyer to store to delivery.", "Explain how a customer changes an address after an order.",
    "Explain how staff check a return and send the money back.", "Explain what happens when a password is reset.",
    "Explain how a daily report gets from a store to a manager.", "Explain how a waiting list works when an event is full.",
    "Explain what happens after a customer sends a support request.", "Explain how a payment is checked before a ticket is sent.",
    "Explain how a team shares a file with the right people.", "Explain how someone books a meeting room and gets a confirmation.",
  ] },
];

export const connectors = ["however", "for example", "on the other hand", "as a result", "in addition", "because", "therefore", "to sum up"];

export function countWords(text: string) {
  return text.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu)?.length ?? 0;
}

export function estimateWpm(text: string, voicedSeconds: number) {
  return voicedSeconds > 0 ? Math.round(countWords(text) * 60 / voicedSeconds) : 0;
}

export function countConnectors(text: string) {
  return connectors.reduce((sum, connector) => sum + (text.match(new RegExp(`\\b${connector}\\b`, "gi"))?.length ?? 0), 0);
}

export function retryMatches(text: string, originals: string[]) {
  const words = ` ${text.toLocaleLowerCase("en").replace(/[^\p{L}\p{N}'’]+/gu, " ").trim()} `;
  return originals.filter((original) => original.trim() && words.includes(` ${original.toLocaleLowerCase("en").replace(/[^\p{L}\p{N}'’]+/gu, " ").trim()} `)).length;
}

export function pronunciationTargets(text: string) {
  return [...new Set(text.toLocaleLowerCase("en").match(/\b[a-z]+(?:ed|th|s|t|d)\b/g) ?? [])].slice(0, 12);
}

export function dueReviewDays(completedAt: string) {
  return [1, 3, 7].map((day) => new Date(Date.parse(completedAt) + day * 86_400_000).toISOString());
}

type LearningEvent = { id: string; type: string; ts: string; payload: Record<string, unknown> };

export function suggestedSpeakingReview(events: LearningEvent[], now = Date.now()) {
  const sessions = events.filter(({ type }) => type === "ai_speaking_session_completed").sort((a, b) => b.ts.localeCompare(a.ts));
  const seen = new Set<string>();
  const completed = new Set(sessions.map(({ payload }) => `${payload.review_of}:${payload.review_slot}`));
  for (const { id, payload } of sessions) {
    const topic = payload.topic_id;
    if (payload.review_of || typeof topic !== "string" || seen.has(topic) || !Array.isArray(payload.review_days)) continue;
    seen.add(topic);
    const slot = payload.review_days.findIndex((date, index) =>
      typeof date === "string" && Date.parse(date) <= now && !completed.has(`${id}:${index}`));
    if (slot !== -1) return { id, topic, slot, level: payload.level === "advanced" ? 2 : payload.level === "intermediate" ? 1 : 0 };
  }
}

export function suggestedTaskReview(events: LearningEvent[], now = Date.now()) {
  const tasks = events.filter(({ type, payload }) => type === "gate_evidence"
    && (payload.gate === "monologue" || payload.gate === "workplace")
    && payload.status === "confirmed").sort((a, b) => b.ts.localeCompare(a.ts));
  const completed = new Set(tasks.map(({ payload }) => `${payload.review_of}:${payload.review_slot}`));
  const seen = new Set<unknown>();
  for (const { id, payload } of tasks) {
    if (payload.review_of || seen.has(payload.topic) || !Array.isArray(payload.review_days)) continue;
    seen.add(payload.topic);
    const slot = payload.review_days.findIndex((date, index) => typeof date === "string" && Date.parse(date) <= now
      && !completed.has(`${id}:${index}`));
    if (slot !== -1) return { id, slot, task: String(payload.gate), index: Number(payload.taskIndex) || 0, scene: Number(payload.sceneIndex) || 0 };
  }
}

export function topSpeakingErrors(events: LearningEvent[]) {
  const counts = new Map<string, { content: string; attempts: Set<string> }>();
  for (const { id, type, payload } of events) {
    if (type !== "speaking_notebook_saved" || !Array.isArray(payload.errors)) continue;
    for (const content of payload.errors) {
      if (typeof content !== "string" || !content.trim()) continue;
      const key = content.trim().toLowerCase();
      const error = counts.get(key) ?? { content, attempts: new Set<string>() };
      error.attempts.add(typeof payload.recording_id === "string" ? payload.recording_id : id);
      counts.set(key, error);
    }
  }
  return [...counts.values()].sort((a, b) => b.attempts.size - a.attempts.size).slice(0, 5);
}
