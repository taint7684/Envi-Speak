import { readFile, writeFile } from "node:fs/promises";

const source = new URL("../data/speaking_topics.txt", import.meta.url);
const destination = new URL("../data/speaking_topics.json", import.meta.url);
const frames = [
  ["How do you {action}?", "Bạn làm thế nào để {action}?", "First, I …"],
  ["When do you need to {action}?", "Khi nào bạn cần {action}?", "I usually do that when …"],
  ["What can you say when you need to {action}?", "Bạn có thể nói gì khi cần {action}?", "I would say, ‘Could we …?’"],
  ["What helps you {action}?", "Điều gì giúp bạn {action}?", "It helps to …"],
  ["Who could help you {action}?", "Ai có thể giúp bạn {action}?", "I could ask … to help me."],
  ["Tell me about a time you had to {action}. What happened next?", "Kể về một lần bạn phải {action}. Chuyện gì xảy ra sau đó?", "At first, I … After that, …"],
  ["How would you help a friend learn to {action}?", "Bạn sẽ giúp một người bạn học cách {action} như thế nào?", "I’d show them how to … because …"],
  ["What could make it difficult to {action}, and how would you handle it?", "Điều gì có thể khiến việc {action} khó khăn và bạn sẽ xử lý thế nào?", "The main difficulty is … so I would …"],
  ["Compare two ways to {action}. Which works better for you?", "So sánh hai cách để {action}. Cách nào phù hợp với bạn hơn?", "Both can work, but I prefer … because …"],
  ["What would you do differently the next time you need to {action}?", "Lần tới khi cần {action}, bạn sẽ làm gì khác?", "Next time I’d … For example, …"],
  ["What do people often miss when they try to {action}? Defend your view with an example.", "Người ta thường bỏ sót điều gì khi cố {action}? Hãy bảo vệ quan điểm bằng một ví dụ.", "One thing people miss is … A case in point is …"],
  ["Suppose you have half the usual time to {action}. What would you keep, change, and why?", "Giả sử bạn chỉ có một nửa thời gian để {action}. Bạn sẽ giữ, đổi điều gì và vì sao?", "I’d keep …, but I’d trade … for …"],
  ["Two people disagree about the best way to {action}. How would you judge their arguments?", "Hai người bất đồng về cách tốt nhất để {action}. Bạn đánh giá lập luận của họ thế nào?", "The stronger argument depends on …"],
  ["When is the obvious approach to {action} a poor choice? Propose an alternative.", "Khi nào cách dễ nghĩ nhất để {action} lại thiếu phù hợp? Hãy đề xuất cách khác.", "That approach works if …, whereas …"],
  ["Propose a principle for people who need to {action}. How would you test whether it holds up?", "Đề xuất một nguyên tắc cho người cần {action}. Bạn sẽ thử xem nó có đứng vững thế nào?", "My general rule is … The exception would be …"],
];

const lines = (await readFile(source, "utf8")).replace(/^\uFEFF/, "").trim().split(/\r?\n/);
const topics = lines.map((line, index) => {
  const [title, text] = line.split("|");
  const actions = text.split(";").map((item) => item.split("="));
  if (!title || actions.length !== 5 || actions.some(([en, vi]) => !en || !vi)) throw new Error(`Invalid topic ${index + 1}`);
  return {
    id: `speaking-${String(index + 1).padStart(2, "0")}`,
    title,
    review_status: "draft",
    levels: [0, 1, 2].map((level) => actions.map(([action, meaning], i) => {
      const [question, vi, model] = frames[level * 5 + i];
      return { question: question.replace("{action}", action), vi: vi.replace("{action}", meaning), model, chunk: action };
    })),
  };
});
if (topics.length !== 30 || new Set(topics.flatMap(({ levels }) => levels.flat().map(({ question }) => question))).size !== 450) {
  throw new Error("Expected 30 topics and 450 unique questions");
}
await writeFile(destination, JSON.stringify(topics, null, 2) + "\n");
