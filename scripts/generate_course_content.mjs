import { readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const write = (file, rows) => writeFileSync(
  new URL(`../data/${file}`, import.meta.url),
  `[\n${rows.map((row) => `  ${JSON.stringify(row)}`).join(",\n")}\n]\n`,
);
const number = (value, width = 3) => String(value).padStart(width, "0");
let topic = 0;
const scenes = [];
for (const line of read("./content_scenarios.txt").trim().split(/\r?\n/)) {
  if (line.startsWith("# ")) {
    topic = Number(line.slice(2));
  } else {
    const [title, task, problem, action, result] = line.split("|");
    if (!title || !task || !problem || !action || !result) throw new Error(`Invalid scene: ${line}`);
    scenes.push({ topic, title, task, problem, action, result });
  }
}
const drafts = { origin: "ai_generated", review_status: "draft" };

const sentenceFrames = [
  ["Tell a friend what you want to do.", (task) => `I want to ${task}.`],
  ["Ask a friend to help you.", (task) => `Could you help me ${task}?`],
  ["Tell a friend what you would like to try.", (task) => `I'd like to ${task}.`],
  ["Explain what you need to do next.", (task) => `I need to ${task} next.`],
  ["Ask a friend how you could start.", (task) => `How can I ${task}?`],
  ["Tell a friend what you plan to do.", (task) => `My plan is to ${task}.`],
  ["Ask a friend for one idea.", (task) => `Do you know a good way to ${task}?`],
];
const sentences = [
  ...scenes.map((scene, index) => {
    const [cue, makeSentence] = sentenceFrames[index % sentenceFrames.length];
    return { ...scene, en: makeSentence(scene.task), cue: `${scene.title}. ${cue}`, layer: "L1", round: 1, cefr: "A2" };
  }),
  ...selectAcrossTopics(53).map((scene) => ({
    ...scene, en: scene.action, cue: `${scene.problem} Explain one thing you did about it.`, layer: "L2", round: 2, cefr: "B1",
  })),
].map(({ topic, cue, layer, round, cefr, en }, i) => ({
  id: `S-${number(857 + i, 4)}`,
  pack: `P-${number(Math.ceil((857 + i) / 10))}`,
  topic, round, layer, cefr, en,
  slots: [],
  cue_en: cue,
  ...drafts,
}));
if (sentences.length !== 144) throw new Error("Expected 144 new Reflex sentences");
write("batch_ai_generated.json", sentences);

// One topic at a time, so both selections retain coverage across all 13 topics.
function selectAcrossTopics(count, preferredTopics = []) {
  const groups = Array.from({ length: 13 }, (_, i) => scenes.filter((scene) => scene.topic === i + 1));
  const ordered = [...groups].sort((a, b) => Number(preferredTopics.includes(b[0].topic)) - Number(preferredTopics.includes(a[0].topic)));
  return Array.from({ length: 7 }, (_, index) => ordered.map((group) => group[index])).flat().slice(0, count);
}

const existingShadowing = JSON.parse(read("../data/shadowing_P5.json"));
write("shadowing_P7.json", [
  ...existingShadowing,
  ...selectAcrossTopics(48).map(({ topic, title, task, problem, action, result }, i) => ({
    id: `companion-${number(i + 13)}`, title, topic,
    lines: [`My plan was to ${task}.`, problem, "I decided to take one small step.", action, result, "Next time I will think about what worked here."],
    ...drafts,
  })),
]);

write("missions.json", selectAcrossTopics(60, [4, 12]).map(({ topic, title, task, problem }, i) => ({
  id: `M-${number(i + 1)}`, topic, title,
  goal: `Find a way to ${task} and agree on a next step.`,
  opening: `I'd like to help you ${task}. What do you want to do first?`,
  twist: `${problem} How will you change the plan?`,
  followup: "What could we do first if the usual plan is not possible?",
  ...drafts,
})));

const readingVersions = [
  (s) => [
    `I wanted to ${s.task}. I thought I knew what to do, so I made a short list of things to try. I wanted a plan that would work on a normal day. I did not expect every part of it to go well, but I thought that I could change it if I needed to.`,
    `${s.problem} For a moment I wanted to stop and try again another day. Instead, I decided to take one step. ${s.action} It was a small change, so I could try it without spending much more time. I waited to see what difference it would make before I tried anything else.`,
    `${s.result} After that, I thought about what to keep for next time. I could see that I did not need a long list. One clear goal and one useful step were enough to get started. If a similar problem comes up, I will keep the goal and change the way I work toward it.`,
  ],
  (s) => [
    `My first goal was to ${s.task}. I knew that it might take more than one try, so I chose to give myself time to see what worked. I had written down how I wanted the day to go. Looking back, I can see that I had thought more about the end result than about the things that could change along the way.`,
    `${s.problem} I had to make a choice: I could keep the first plan or try something smaller. I decided to try the smaller step first. ${s.action} Once I did that, I had more information than before. It was easier to see what I could control and what I would have to leave for another time.`,
    `${s.result} The result helped me see that making a change early can save time. The next time I do something like this, I will check the first step before I spend time on the rest of the plan. If it works, I can keep going. If it does not, I can try a different way.`,
  ],
  (s) => [
    `When I set out to ${s.task}, I had a clear idea of what the final result should look like. What I had not considered was how much my plan depended on things going as expected. I could not be sure that everyone would have the same information or that the time I had set aside would be enough. I needed a way to make progress even if one part of the plan changed.`,
    `${s.problem} At that point, I needed to work out which part of the original goal still mattered. The fact that the first plan was difficult did not mean the whole idea was out of reach. ${s.action} That gave me a chance to learn something from the situation before deciding how much more time or work to put into it.`,
    `${s.result} In the end, I learned more from that one change than from the plan I started with. I would still make a plan next time, but I would also leave room to change course. There is value in being clear about what matters and being open about how to get there. That is the part of the experience I would share with someone who was facing a similar choice.`,
  ],
];
const levelChunks = ["take one step", "make a choice", "leave room"];

write("reading_passages.json", scenes.slice(0, 90).map((scene, index) => {
  const level = index % readingVersions.length;
  const alternatives = [scenes[(index + 1) % scenes.length], scenes[(index + 2) % scenes.length]];
  const questions = [
    ["What did the writer want to do at first?", "task"],
    ["What got in the way?", "problem"],
    ["Which action did the writer take?", "action"],
  ].map(([question, key], questionIndex) => {
    const answer = (index + questionIndex) % 3;
    const options = alternatives.map((other) => other[key]);
    options.splice(answer, 0, scene[key]);
    return { question, options, answer };
  });
  return {
    id: `R-${number(index + 1)}`,
    topic: scene.topic, title: scene.title, level: ["A2", "B1", "B2"][level],
    paragraphs: readingVersions[level](scene), questions,
    summary: ["Describe the first goal.", "Explain the problem and the action.", "Say what happened in the end."],
    chunks: [scene.task, levelChunks[level]],
    ...drafts,
  };
}));
