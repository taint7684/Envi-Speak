import { b2Grammar, completedSentence, sentenceLayers, tenses, type GrammarDifficulty } from "./spoken-grammar";
import vocabulary from "../../data/vocabulary_3000.json";

const vocabularyForms = new Set(vocabulary.flat());
export function usesCourseVocabulary(text: string) {
  const tokens = text.toLowerCase().replace(/’/g, "'")
    .replace(/\bwon't\b/g, "will not").replace(/\bcan't\b/g, "can not")
    .replace(/\b([a-z]+)n't\b/g, "$1 not").replace(/'m\b/g, " am").replace(/'re\b/g, " are")
    .replace(/'ve\b/g, " have").replace(/'ll\b/g, " will").replace(/'d\b/g, " would").replace(/'s\b/g, " is")
    .match(/[a-z]+/g) ?? [];
  return tokens.every((word) => vocabularyForms.has(word));
}

export const formats = ["multiple_choice", "error_correction", "rearrange", "translate", "cloze", "transform", "situation", "dialogue"] as const;
export type ExerciseFormat = typeof formats[number];
export type Exercise = {
  id: string; topicId: number; format: ExerciseFormat; difficulty: GrammarDifficulty;
  prompt: string; situation: string; hints?: string[]; options?: string[];
  answer: string; example: string; explanation: string;
};
export const grammarTopics = [
  ...sentenceLayers.map(({ title, pattern }) => ({ title, rule: pattern, lesson: undefined })),
  ...[...tenses, ...b2Grammar].map((lesson) => ({ title: lesson.title, rule: lesson.patterns.join(" "), lesson })),
];

// A bilingual speaking model and one precise transformation for each topic.
const models = [
  ["Tôi đọc báo cáo.", "I read the report.", "The report", "Thêm người thực hiện «I» và hành động «read».", "Đặt người thực hiện trước động từ, rồi đến đối tượng."],
  ["Tôi thường đọc báo cáo.", "I usually read the report.", "I read the report.", "Thêm «usually» vào vị trí trung tính.", "Usually đứng trước động từ thường, nhưng sau be."],
  ["Chúng tôi gặp khách hàng ở văn phòng.", "We meet the client at the office.", "We meet the client.", "Thêm nơi gặp «at the office».", "Dùng at khi coi văn phòng là địa điểm hẹn."],
  ["Tôi gặp nhóm ở văn phòng lúc chín giờ.", "I meet the team at the office at nine.", "I meet the team at the office.", "Thêm giờ «at nine» sau nơi chốn.", "Dùng at trước giờ cụ thể."],
  ["Tôi gặp nhóm lúc chín giờ thứ Hai.", "I meet the team at nine on Monday.", "I meet the team at nine.", "Thêm ngày «on Monday».", "Dùng on trước thứ. Trong mẫu này, đặt thứ sau giờ."],
  ["Cô ấy đọc báo cáo mỗi sáng.", "She reads the report every morning.", "I read the report every morning.", "Đổi chủ ngữ thành «She».", "Với she ở hiện tại đơn, read thành reads."],
  ["Tôi đang viết báo cáo.", "I am writing the report.", "I write the report.", "Đổi sang hành động đang diễn ra.", "Dùng am + writing cho hành động đang làm."],
  ["Tôi đã gửi báo cáo rồi.", "I have sent the report.", "I send the report.", "Nói việc vừa hoàn thành, kết quả còn liên quan.", "Dùng have + sent. Tránh thêm thời điểm quá khứ đã kết thúc."],
  ["Cô ấy gọi cho tôi hôm qua.", "She called me yesterday.", "She calls me.", "Đổi thành một việc đã xảy ra hôm qua.", "Yesterday là mốc đã kết thúc nên dùng called."],
  ["Tôi sẽ gọi cho khách hàng.", "I will call the client.", "The client is waiting.", "Đưa ra quyết định ngay lúc nói, dùng «I», «call», «the client».", "Sau will dùng động từ nguyên mẫu call."],
  ["Chúng tôi định mở một cửa hàng.", "We are going to open a shop.", "We open a shop.", "Dùng be going to để nói kế hoạch đã có.", "Với we dùng are, rồi going to + open."],
  ["Nếu bạn đến sớm, tôi sẽ mở cửa.", "If you come early, I will open the door.", "You may come early. I will open the door.", "Nối hai ý bằng điều kiện loại 1.", "Mệnh đề if dùng hiện tại đơn. Kết quả dùng will + động từ."],
  ["Báo cáo được gửi mỗi sáng.", "The report is sent every morning.", "They send the report every morning.", "Đưa báo cáo lên đầu câu và dùng bị động.", "The report số ít nên dùng is + sent."],
  ["Đây là người đã mở cửa.", "This is the person who opened the door.", "This is the person. The person opened the door.", "Nối câu bằng who.", "Who thay cho người làm chủ ngữ trong mệnh đề quan hệ."],
  ["Dù mệt, tôi vẫn hoàn thành báo cáo.", "Although I was tired, I finished the report.", "I was tired. I finished the report.", "Nêu sự tương phản bằng although.", "Although đã tạo quan hệ tương phản. Không thêm but giữa hai mệnh đề."],
  ["Cô ấy nói rằng cô ấy cần thêm thời gian.", "She said that she needed more time.", "She said, “I need more time.”", "Tường thuật bằng said that và lùi thì.", "Đổi I thành she và need thành needed trong ngữ cảnh tường thuật này."],
] as const;

export function speakingModel(topicId: number) {
  const [vi, en, before, instruction, explanation] = models[topicId];
  return { vi, en, before, instruction, explanation, hints: [...new Set(en.match(/[a-z]+/gi))].slice(0, 6) };
}

function shuffle<T>(items: readonly T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

const mistakes = [
  "I the report read.", "I read usually the report.", "We meet the client on the office.",
  "I meet the team at the office in nine.", "I meet the team at nine in Monday.",
  "She read the report every morning.", "I am write the report.", "I have send the report.",
  "She calls me yesterday.", "I will calls the client.", "We going to open a shop.",
  "If you come early, I will opens the door.", "The report is send every morning.",
  "This is the person which opened the door.", "Although I was tired, but I finished the report.",
  "She said that I need more time.",
];
const translations = [
  ["Chúng tôi kiểm tra báo cáo.", "We check the report."],
  ["Tôi không bao giờ bỏ bữa sáng.", "I never miss breakfast."],
  ["Tôi làm việc ở tầng hai.", "I work on the second floor."],
  ["Cô ấy gọi cho tôi lúc mười giờ.", "She calls me at ten."],
  ["Chúng tôi gặp nhau lúc sáu giờ thứ Sáu.", "We meet at six on Friday."],
  ["Anh ấy đi bộ đi làm mỗi ngày.", "He walks to work every day."],
  ["Họ đang đợi xe buýt.", "They are waiting for the bus."],
  ["Chúng tôi đã hoàn thành phần đầu.", "We have finished the first part."],
  ["Tôi bị lỡ xe buýt hôm qua.", "I missed the bus yesterday."],
  ["Tôi sẽ mở cửa.", "I will open the door."],
  ["Cô ấy định đi thăm bố mẹ.", "She is going to visit her parents."],
  ["Nếu có nhiều thời gian hơn, tôi sẽ giúp.", "If I had more time, I would help."],
  ["Cửa được khóa vào ban đêm.", "The door is locked at night."],
  ["Đây là báo cáo mà tôi đã gửi.", "This is the report that I sent."],
  ["Tôi đi sớm để kịp xe buýt.", "I left early so that I could catch the bus."],
  ["Có vẻ chúng ta cần thêm thời gian.", "It seems that we need more time."],
] as const;

function bank(topicId: number, difficulty: GrammarDifficulty): Exercise[] {
  const model = speakingModel(topicId);
  const base = { topicId, difficulty, explanation: model.explanation };
  const make = (format: ExerciseFormat, key: string, prompt: string, situation: string, answer: string, example: string, options?: string[], hints?: string[]): Exercise =>
    ({ ...base, id: `sg:${topicId}:${difficulty}:${format}:${key}`, format, prompt, situation, answer, example, options, hints });
  const catalog = grammarTopics[topicId].lesson?.questions.filter((row) => row.difficulty === difficulty);
  const bankRows: Exercise[] = (catalog ?? sentenceLayers[topicId]?.exercises.filter((row) => row.difficulty === difficulty)
    .map((row) => {
      const correct = row.chunks.join(" ");
      const [first, second, ...rest] = row.chunks;
      return { scene: row.cue, frame: "___.", answer: correct, options: [
        [...rest, second, first].join(" "), [second, ...rest, first].join(" "),
      ], missing: row.chunks.at(-1)!, cloze: `${row.chunks.slice(0, -1).join(" ")} ___.` };
    }) ?? [])
    .flatMap((row, index) => {
      const example = completedSentence(row.frame, row.answer);
      if (!usesCourseVocabulary(example)) return [];
      const words = example.replace(/[.!?]$/, "").split(/\s+/);
      const wrong = row.options.filter((option) => option !== row.answer);
      const key = String(index);
      const explanation = `${grammarTopics[topicId].rule.split(/(?<=\.)\s+/)[0]} Đối chiếu dạng dùng trong câu mẫu.`;
      return [
        { ...make("cloze", key, "cloze" in row ? row.cloze : row.frame, row.scene, "missing" in row ? row.missing : row.answer, example), explanation },
        { ...make("rearrange", key, "Ghép các từ thành câu.", row.scene, example, example, shuffle(words)), explanation },
        ...wrong.length ? [
          { ...make("multiple_choice", key, "Chọn câu hoàn chỉnh đúng.", row.scene, example, example,
            shuffle([example, ...wrong.slice(0, 3).map((option) => completedSentence(row.frame, option))])), explanation },
          { ...make("error_correction", key, completedSentence(row.frame, wrong[0]), row.scene, example, example), explanation },
          { ...make("situation", key, "Chọn câu phù hợp với tình huống trên.", row.scene, example, example,
            shuffle([example, ...wrong.slice(0, 3).map((option) => completedSentence(row.frame, option))])), explanation },
        ] : [],
      ];
    });

  const wrong = mistakes[topicId];
  const dialogue = grammarTopics[topicId].lesson?.miniDialogue;
  const options = shuffle([model.en, wrong, models[(topicId + 1) % models.length][1]]);
  const [translationVi, translationEn] = translations[topicId];
  return [
    ...bankRows,
    make("multiple_choice", "model", "Chọn câu đúng và đúng ý.", model.vi, model.en, model.en, options),
    make("translate", "model", model.vi, "Nói ý này bằng tiếng Anh theo cấu trúc đang luyện.", model.en, model.en, undefined, model.hints),
    make("translate", "alternative", translationVi, "Viết lại ý này bằng tiếng Anh.", translationEn, translationEn,
      undefined, [...new Set(translationEn.match(/[a-z]+/gi))].slice(0, 6)),
    make("transform", "model", model.before, model.instruction, model.en, model.en),
    make("situation", "model", "Chọn câu phù hợp nhất.", model.vi, model.en, model.en, options),
    make("dialogue", "model", "A: Can you give me an example?\nB: ___", model.vi, model.en, model.en, options),
    make("error_correction", "model", wrong, model.vi, model.en, model.en),
    ...(dialogue && dialogue.length > 1 && usesCourseVocabulary(dialogue[1].text) ? [make("dialogue", "lesson", `${dialogue[0].speaker}: ${dialogue[0].text}\n${dialogue[1].speaker}: ___`,
      "Hoàn thành lượt đáp theo câu mẫu của bài.", dialogue[1].text, dialogue[1].text,
      shuffle([...new Set([dialogue[1].text, wrong, model.en])]))] : []),
  ];
}

export function drawGrammarSet(topicIds: number[], total: 15 | 24 | 30, previous: readonly Exercise[] = [], balanced = false): Exercise[] {
  const easy = Math.round(total * .4);
  const medium = Math.floor(total * .4);
  const targets = [...Array<GrammarDifficulty>(easy).fill("easy"), ...Array<GrammarDifficulty>(medium).fill("medium"),
    ...Array<GrammarDifficulty>(total - easy - medium).fill("hard")];
  const previousExamples = new Set(previous.map(({ example }) => example.toLowerCase()));
  const chosenExamples = new Set<string>();
  const selected: Exercise[] = [];
  const formatOrder = balanced ? formats : shuffle(formats);
  const topics = shuffle(topicIds);
  const options = new Map<string, Exercise[]>();
  for (const topic of topicIds) for (const difficulty of ["easy", "medium", "hard"] as const) {
    options.set(`${topic}:${difficulty}`, shuffle(bank(topic, difficulty)));
  }
  for (const [index, difficulty] of targets.entries()) {
    const preferredTopic = topics[index % topics.length];
    const orderedTopics = [preferredTopic, ...topics.filter((topic) => topic !== preferredTopic)];
    const pool = (balanced ? [preferredTopic] : orderedTopics).flatMap((topic) => options.get(`${topic}:${difficulty}`) ?? []);
    const available = pool.filter(({ example }) => !chosenExamples.has(example.toLowerCase()));
    const fresh = available.filter(({ example }) => !previousExamples.has(example.toLowerCase()));
    const desired = formatOrder[index % formatOrder.length];
    const row = fresh.find(({ format }) => format === desired) ?? fresh[0];
    if (!row) throw new Error("Không đủ câu cho bộ luyện ngữ pháp.");
    selected.push(row);
    chosenExamples.add(row.example.toLowerCase());
  }
  return selected;
}
