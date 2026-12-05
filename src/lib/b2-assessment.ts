export const b2Criteria = [
  {
    id: "monologue", title: "Độc thoại", target: "2–3 phút · Ý kiến, lý do, ví dụ",
    tasks: [{ title: "Trình bày quan điểm", cue: "Should people work from home more often? Share your view, give a reason, and tell a familiar example. Link your ideas as you speak.", limit: 180 }],
    checks: ["Nêu quan điểm rõ", "Đưa lý do", "Kể ví dụ cụ thể", "Dùng từ nối tự nhiên và giữ mạch nói"],
  },
  {
    id: "interaction", title: "Tương tác đời sống", target: "15–20 phút · Người đối thoại thật",
    tasks: [],
    checks: ["Chủ động xin nhắc lại hoặc hỏi rõ", "Xác nhận ý của người đối diện", "Đã có tình huống quên từ và luôn dùng tiếng Anh để nói vòng"],
  },
  {
    id: "workplace", title: "Họp BA/IT", target: "5 tình huống · 5 bản ghi riêng",
    tasks: [
      { title: "Báo cáo tiến độ", cue: "Give a project update. Say what is done, what is blocked, and what you will do next." },
      { title: "Hỏi đào sâu yêu cầu", cue: "The client says the report must be easy to use. Ask who will use it, what they need to see, and how you will know it works for them." },
      { title: "Tóm tắt và chốt ý khách hàng", cue: "The client needs a weekly report for sales leads by Friday. It must show sales by area. Read back the key points and ask the client to confirm them." },
      { title: "Phản biện hoặc từ chối lịch sự", cue: "A colleague wants to add a new feature one day before the demo. Respond politely, explain your concern, and suggest another plan." },
      { title: "Giải thích luồng và rủi ro", cue: "Explain how an online order moves from a buyer to a store and then to delivery. Tell someone new to the system what could go wrong and how you would reduce the risk." },
    ],
    checks: ["Nói rõ việc đã xong, trở ngại và bước tới", "Hỏi được người dùng, nhu cầu và cách xác nhận", "Chốt đúng đầu việc, hạn giao và xin xác nhận", "Bất đồng lịch sự, có lý do và phương án", "Giải thích rõ các bước, rủi ro và cách giảm rủi ro"],
  },
  {
    id: "fluency", title: "Tốc độ phản xạ", target: "10 phút · ≤ 2 giây · ≤ 2 lần khựng · 0 từ tiếng Việt",
    tasks: [
      { title: "Câu quen 1", cue: "What do you do on a usual workday?" },
      { title: "Câu quen 2", cue: "What did you do last weekend?" },
      { title: "Lượt nói 10 phút", cue: "What do you enjoy doing in your free time? Keep talking for ten minutes. Describe what you do, how you started, and what you would tell a friend who wants to try it.", limit: 600 },
    ],
    checks: [],
  },
  {
    id: "intelligibility", title: "Độ dễ hiểu", target: "Âm cuối · Trọng âm · Hiểu ngay lần đầu",
    tasks: [{ title: "Mẫu nói gửi người nghe", cue: "Tell a colleague what happened: I checked the last report and sent it on Monday. The record shows a problem, but the team has a plan. Then give the update again in your own words." }],
    checks: ["Người nghe xác nhận âm cuối rõ", "Người nghe xác nhận đúng trọng âm ở từ cốt lõi", "Người nghe nhắc lại đúng ý chính ngay lần đầu, không cần đoán từ"],
  },
] as const;

export type B2Criterion = (typeof b2Criteria)[number];
export type B2Evidence = { id: string; elapsed: number; onset: number | null; pauses: number };
export type B2Result = {
  evidence: Record<number, B2Evidence>;
  checks: boolean[];
  note: string;
  minutes: string;
  vietnameseWords: string;
  checkedAt?: string;
};

export function b2Readiness(criterion: B2Criterion, result: B2Result) {
  const hasRecordings = criterion.tasks.every((_, i) => Boolean(result.evidence[i]));
  const hasChecks = criterion.checks.every((_, i) => result.checks[i] === true);
  switch (criterion.id) {
    case "monologue":
      return hasRecordings && hasChecks && result.evidence[0].elapsed >= 120 && result.evidence[0].elapsed <= 180;
    case "interaction":
      return Number(result.minutes) >= 15 && Number(result.minutes) <= 20 && hasChecks && Boolean(result.note.trim());
    case "workplace":
      return hasRecordings && hasChecks;
    case "fluency":
      return hasRecordings && criterion.tasks.every((_, i) => {
        const onset = result.evidence[i].onset;
        return onset !== null && onset <= 2000;
      }) && result.evidence[2].elapsed >= 600 && result.evidence[2].pauses <= 2 && result.vietnameseWords.trim() === "0";
    case "intelligibility":
      return hasRecordings && hasChecks && Boolean(result.note.trim());
  }
}
