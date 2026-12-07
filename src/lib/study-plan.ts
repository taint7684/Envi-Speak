export interface StudyPlanLink {
  href: string;
  label: string;
}

export interface StudyPlanBlock {
  kind: "study" | "break";
  title: string;
  details: string;
  durationMinutes: number;
  startMinute: number;
  endMinute: number;
  links: StudyPlanLink[];
}

export interface StudyPlan {
  totalMinutes: number;
  focusMinutes: number;
  breakMinutes: number;
  blocks: StudyPlanBlock[];
}

interface Activity {
  title: string;
  details: string;
  weight: number;
  links: StudyPlanLink[];
}

const shortActivities: Activity[] = [
  {
    title: "Gọi từ và cụm từ thành tiếng",
    details: "Mặc định học 10 câu mới, ôn câu đến hạn rồi có thể mở thêm từng 10 câu nếu còn thời gian.",
    weight: 20,
    links: [
      { href: "/vocabulary", label: "Từ vựng" },
      { href: "/flashcards", label: "Cụm từ phản xạ" },
    ],
  },
  {
    title: "Luyện một mẫu câu bằng lời",
    details: "Chọn một mẫu ngữ pháp để tự nói câu đời sống, hoặc nghe rồi nhại một đoạn ngắn; không dịch quy tắc.",
    weight: 30,
    links: [
      { href: "/spoken-grammar", label: "Ngữ pháp nói" },
      { href: "/shadowing", label: "Shadowing" },
    ],
  },
  {
    title: "Nói ngắn, không dịch trong đầu",
    details: "Chọn câu hỏi A2/B1, bắt đầu trả lời trong vài giây bằng 2–4 câu đơn giản; nếu ngại, bắt đầu với Reflex.",
    weight: 50,
    links: [
      { href: "/ai-speaking", label: "AI Speaking" },
      { href: "/conversation", label: "Free Talk" },
    ],
  },
];

const fullActivities: Activity[] = [
  {
    title: "Ôn từ/cụm từ để bật ra khi nói",
    details: "Học 10 câu mới mặc định, ôn theo lịch FSRS; có thể học tiếp theo từng 10 câu và kiểm tra ngẫu nhiên mỗi mốc 50 câu đã biết.",
    weight: 20,
    links: [
      { href: "/vocabulary", label: "Từ vựng" },
      { href: "/flashcards", label: "Cụm từ phản xạ" },
    ],
  },
  {
    title: "Ngữ pháp dùng ngay trong câu nói",
    details: "Chọn bài A2/B1, trả lời thành tiếng rồi tự tạo 3 câu về đời sống hoặc công việc; không dịch quy tắc.",
    weight: 20,
    links: [{ href: "/spoken-grammar", label: "Mở Ngữ pháp nói" }],
  },
  {
    title: "Nghe, nhại và phát âm",
    details: "Nghe một đoạn ngắn, nhại âm cuối và nhịp câu; tắt mẫu rồi kể lại bằng lời của bạn.",
    weight: 15,
    links: [
      { href: "/shadowing", label: "Shadowing" },
      { href: "/pronunciation", label: "Phát âm" },
    ],
  },
  {
    title: "Nói chủ động, giảm sợ sai",
    details: "Chọn chủ đề A2/B1, bắt đầu trong vài giây, nói 2–4 câu rồi thêm một lý do/ví dụ; không viết kịch bản.",
    weight: 30,
    links: [
      { href: "/ai-speaking", label: "AI Speaking" },
      { href: "/conversation", label: "Free Talk" },
    ],
  },
  {
    title: "Đóng vai tình huống đời sống và IT/BA",
    details: "Luyện cập nhật tiến độ, hỏi lại yêu cầu, chốt ý khách hoặc giải thích vấn đề đơn giản; cũng có thể mô tả một ảnh bằng lời.",
    weight: 15,
    links: [
      { href: "/conversation", label: "Free Talk" },
      { href: "/picture-talk", label: "Talk Picture" },
    ],
  },
];

function allocateMinutes(totalMinutes: number, activities: Activity[]) {
  const fiveMinuteUnits = Math.floor(totalMinutes / 5);
  const weightTotal = activities.reduce((sum, activity) => sum + activity.weight, 0);
  const exactUnits = activities.map((activity) => fiveMinuteUnits * activity.weight / weightTotal);
  const allocatedUnits = exactUnits.map(Math.floor);
  const remainingUnits = fiveMinuteUnits - allocatedUnits.reduce((sum, units) => sum + units, 0);
  const order = exactUnits
    .map((units, index) => ({ index, fraction: units - allocatedUnits[index] }))
    .sort((left, right) => right.fraction - left.fraction);

  for (let i = 0; i < remainingUnits; i += 1) {
    allocatedUnits[order[i].index] += 1;
  }

  const durations = allocatedUnits.map((units) => units * 5);
  durations[durations.length - 1] += totalMinutes % 5;
  return durations;
}

export function createStudyPlan(totalMinutes: number): StudyPlan {
  if (!Number.isInteger(totalMinutes) || totalMinutes < 15 || totalMinutes > 480) {
    throw new RangeError("Study time must be an integer from 15 to 480 minutes.");
  }

  const breakCount = Math.floor((totalMinutes - 1) / 50);
  const breakMinutes = breakCount * 5;
  const focusMinutes = totalMinutes - breakMinutes;
  const activities = totalMinutes < 60 ? shortActivities : fullActivities;
  const activityDurations = allocateMinutes(focusMinutes, activities);
  const blocks: StudyPlanBlock[] = [];
  let elapsed = 0;
  let focusedSinceBreak = 0;
  let insertedBreaks = 0;

  function addBlock(block: Omit<StudyPlanBlock, "startMinute" | "endMinute">) {
    blocks.push({
      ...block,
      startMinute: elapsed,
      endMinute: elapsed + block.durationMinutes,
    });
    elapsed += block.durationMinutes;
  }

  activities.forEach((activity, index) => {
    let remaining = activityDurations[index];
    while (remaining > 0) {
      const untilBreak = insertedBreaks < breakCount ? 45 - focusedSinceBreak : remaining;
      const durationMinutes = Math.min(remaining, untilBreak);
      addBlock({
        kind: "study",
        title: activity.title,
        details: activity.details,
        durationMinutes,
        links: activity.links,
      });
      remaining -= durationMinutes;
      focusedSinceBreak += durationMinutes;

      if (focusedSinceBreak === 45 && insertedBreaks < breakCount) {
        addBlock({
          kind: "break",
          title: "Nghỉ ngắn",
          details: "Rời màn hình, uống nước và thư giãn mắt.",
          durationMinutes: 5,
          links: [],
        });
        focusedSinceBreak = 0;
        insertedBreaks += 1;
      }
    }
  });

  if (elapsed !== totalMinutes || insertedBreaks !== breakCount) {
    throw new Error("Study plan durations do not match the requested time.");
  }

  return { totalMinutes, focusMinutes, breakMinutes, blocks };
}
