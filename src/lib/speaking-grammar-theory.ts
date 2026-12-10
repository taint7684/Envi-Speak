import { grammarTopics, speakingModel } from "./speaking-grammar-sets";

const samples = [
  ["I make tea.", "Our team checks the report.", "What do you do before work?", "I make tea and read the news.", "Nói ba câu về việc bạn làm hôm nay. Mỗi câu phải có người, hành động và đối tượng.", "Nói theo cụm «I make tea» rồi thêm chi tiết nếu cần."],
  ["I never miss breakfast.", "Our team usually meets on Monday.", "Do you always eat at home?", "No, I sometimes eat at work.", "Mô tả ba thói quen với usually, never và sometimes. Thêm một câu be + always.", "Sometimes có thể đứng đầu câu để mở ý."],
  ["I work on the second floor.", "Let's meet at the office.", "Where do you usually work?", "I work in a small room at home.", "Mô tả nơi bạn làm việc và hai nơi bạn hay gặp người khác. Dùng at, in và on.", "Dùng at home khi nói đơn giản về địa điểm."],
  ["I get up at seven.", "We check the report in the morning.", "What time do we meet?", "We meet at the office at nine.", "Mô tả ba việc trong ngày có nơi chốn và giờ. Dùng ít nhất hai mốc giờ cụ thể.", "Khi đã rõ địa điểm, có thể đáp ngắn «At nine.»"],
  ["I see my parents on Sunday.", "We meet at six on Friday.", "When is the next call?", "It's at ten on Tuesday.", "Nói lịch của bạn cho ba ngày trong tuần. Đặt cụm thứ sau giờ trong ít nhất hai câu.", "Nói «this Friday» hoặc «every Friday», không cần on."],
  ["I walk to work.", "The call starts at nine.", "Does your team meet every week?", "Yes, we meet on Mondays.", "Mô tả hai thói quen của bạn và một việc đồng nghiệp làm. Đặt một câu hỏi với does.", "Trong hội thoại, dùng don't và doesn't."],
  ["I'm waiting for the bus.", "We're testing the new system.", "Are you free now?", "Not yet. I'm helping a client.", "Cập nhật ba việc đang diễn ra quanh bạn. Dùng am, is và are + V-ing.", "Dùng I'm, she's, we're để nói gọn."],
  ["I've lost my key.", "We've finished the first part.", "Have you sent the report?", "Yes, I've just sent it.", "Nói hai việc bạn đã làm và một việc chưa làm. Dùng already, just hoặc yet.", "Dùng I've, we've và haven't khi nói."],
  ["I missed the bus yesterday.", "We met the client last Friday.", "Did you call the client?", "Yes, I called her this morning.", "Kể ba việc xảy ra hôm qua. Thêm một câu hỏi với did và một câu với didn't.", "Với did hoặc didn't, đưa động từ chính về nguyên mẫu."],
  ["I'll open the door.", "I think the meeting will end soon.", "The client is waiting.", "I'll call her now.", "Đưa ra một quyết định ngay lúc nói, một lời đề nghị giúp đỡ và một dự đoán với will.", "Dùng I'll để nhận việc ngay khi nghe yêu cầu."],
  ["It's going to rain.", "We're going to meet the client tomorrow.", "What are you going to do this weekend?", "I'm going to visit my parents.", "Nói hai kế hoạch đã có và một dự đoán dựa trên dấu hiệu bạn thấy. Dùng going to cả ba lần.", "Giữ đủ am/is/are trước going to."],
  ["If we start now, we'll finish early.", "If I had more time, I'd help.", "What if the client comes early?", "If she comes early, I'll open the door.", "Nêu một rủi ro thật và hệ quả với if loại 1. Sau đó nêu một phương án giả định với loại 2.", "Dùng we'll hoặc I'd ở vế kết quả khi ý đã rõ."],
  ["The door is locked at night.", "The report was sent yesterday.", "When is the report sent?", "It's sent every morning.", "Giải thích một quy trình ở chỗ làm bằng hai câu bị động. Nói thêm một việc đã hoàn tất hôm qua.", "Lược by + người làm khi người nghe không cần biết ai thực hiện."],
  ["This is the place where we first met.", "Here's the report that I sent.", "Who is the person by the door?", "She's the person who wrote the report.", "Giải thích một người, một vật và một nơi quen thuộc. Dùng who, that hoặc which, và where.", "Trong mệnh đề xác định, có thể bỏ that khi nó làm tân ngữ."],
  ["I left early so that I could catch the bus.", "The call ended late. As a result, I missed the bus.", "How did the meeting go?", "Although it started late, we finished on time.", "Nói về một việc không như kế hoạch. Dùng although, so that và as a result để nối ba ý.", "Nói thành hai câu ngắn khi dùng as a result để người nghe dễ theo dõi."],
  ["It seems that we need more time.", "From my point of view, we should wait.", "What did the client say?", "She said that she needed more time.", "Tường thuật một yêu cầu với said that, nêu nhận xét với it seems và làm rõ ý với what I mean is.", "Có thể bỏ that sau said khi câu dễ hiểu."],
] as const;

const followUps = [
  "I read the news on the bus.", "I usually eat here, too.", "Is it quiet there?",
  "I'll be there at nine.", "I'll put it on my list.", "What time does it start?",
  "When can I call you back?", "Thanks. I'll read it now.", "Thanks for calling her.",
  "Thanks. Can you tell her I'll call later?", "How long are you going to stay?",
  "Good. I'll let her know.", "Who gets a copy?", "Can I ask her about it?",
  "Did you have time for questions?", "What I mean is, we should give her another day.",
];

export function getSpeakingTheory(topicId: number) {
  const topic = grammarTopics[topicId];
  const model = speakingModel(topicId);
  const [everyday, work, question, response, prompt, natural] = samples[topicId];
  return {
    rules: topic.lesson?.patterns ?? [topic.rule],
    use: topic.lesson?.whenToUse.slice(0, 2) ?? [topic.rule],
    avoid: topic.lesson?.whenNotToUse.slice(0, 2) ?? ["Tránh dịch nguyên trật tự từng từ từ tiếng Việt. So sánh với câu mẫu."],
    mistakes: topic.lesson?.vietnameseMistakes.slice(0, 2) ?? [{ wrong: ["I the report read.", "I read usually the report.", "We meet the client on the office.", "I meet the team in nine.", "I meet the team in Monday."][topicId], right: model.en, reason: model.explanation }],
    examples: [model.en, everyday, work],
    dialogue: [question, response, followUps[topicId]],
    prompt, natural,
  };
}
