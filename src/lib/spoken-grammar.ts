import { grammarExerciseExtensions } from "./grammar-exercise-extensions";

﻿export type GrammarUse = { label: string; example: string };
export type GrammarDifficulty = "easy" | "medium" | "hard";
export type GrammarQuestion = {
  scene: string;
  frame: string;
  answer: string;
  options: string[];
  mode: "choice" | "fill" | "correction" | "completion";
  difficulty: GrammarDifficulty;
};

export type VietnameseMistake = { wrong: string; right: string; reason: string };
export type DialogueLine = { speaker: string; text: string };

export type GrammarLesson = {
  id: string;
  title: string;
  patterns: string[];
  whenToUse: string[];
  whenNotToUse: string[];
  vietnameseMistakes: VietnameseMistake[];
  uses: GrammarUse[];
  miniDialogue: DialogueLine[];
  speakingPrompt: string;
  questions: GrammarQuestion[];
  explanations: string[];
  speak: string;
};

export type SentenceLayerExercise = {
  cue: string;
  chunks: string[];
  difficulty: GrammarDifficulty;
};

function lesson(
  id: string, title: string, patterns: string[], uses: string[],
  questions: string[], speak: string,
  whenToUse: string[], whenNotToUse: string[],
  vietnameseMistakes: VietnameseMistake[], miniDialogue: DialogueLine[], speakingPrompt: string,
): GrammarLesson {
  return {
    id, title, patterns, explanations: [], speak,
    uses: uses.map((row) => {
      const [label, example] = row.split("|");
      return { label, example };
    }),
    whenToUse, whenNotToUse, vietnameseMistakes, miniDialogue, speakingPrompt,
    questions: questions.map((row, index) => {
      const [scene, frame, answer, first, second] = row.split("|");
      const options = [first, second];
      options.splice(index % 3, 0, answer);
      return {
        scene, frame, answer, options,
        mode: index >= 8 ? "correction" : "choice",
        difficulty: index < 6 ? "easy" : "medium",
      };
    }),
  };
}

export const tenses = [
  lesson("present-simple", "Present Simple · Hiện tại đơn",
    ["+ S + V nguyên mẫu (he/she/it: V-s/-es). Với be: am/is/are.", "− S + do/does not + V. Với be: am/is/are + not.", "? Do/Does + S + V? Với be: Am/Is/Are + S?"],
    ["Thói quen|I check my email before breakfast.", "Sự thật hoặc quy trình ổn định|The system saves a copy at the end of each day.", "Lịch cố định|The next team meeting starts at nine."],
    [
      "A daily habit|I ___ water before work.|drink|am drinking|drank",
      "Each Monday|She ___ the team at nine.|calls|call|called",
      "How the system works|It ___ a copy every night.|saves|save|is save",
      "An ongoing fact|They ___ near the station.|live|lives|lived last year",
      "A regular timetable|The bus ___ at six each day.|leaves|leave|is leave",
      "A habit your colleague does not have|He ___ work on Sundays.|does not|do not|is not",
      "Ask about a routine|___ you check the report every Friday?|Do|Does|Did yesterday",
      "Ask about a rule|___ this system need a password?|Does|Do|Is",
      "Say how your team usually works|We ___ at home on Fridays.|work|works|worked last Friday",
      "Correct the present fact about two people|My friends ___ in town.|are|is|was",
    ],
    "Tell a new colleague two things you do each day and one rule your team follows. Ask the colleague about a routine.",
    [
      "Mô tả thói quen hàng ngày hoặc sự thật không thay đổi.",
      "Nói về lịch trình cố định (phim, xe buýt, lịch họp).",
    ],
    [
      "Không dùng cho việc đang xảy ra ngay lúc này (dùng Present Continuous).",
      "Không dùng với thời điểm đã kết thúc như yesterday (dùng Past Simple).",
    ],
    [
      { wrong: "She work in an office.", right: "She works in an office.", reason: "Với he/she/it, động từ phải thêm -s/-es." },
      { wrong: "I does not like coffee.", right: "I do not like coffee.", reason: "Với I, dùng do not + động từ nguyên mẫu, không thêm -s." },
      { wrong: "Does he likes music?", right: "Does he like music?", reason: "Sau does, dùng động từ nguyên mẫu, không thêm -s." },
    ],
    [
      { speaker: "Receptionist", text: "Good morning. Do you have an appointment?" },
      { speaker: "Visitor", text: "Yes, I always check in at the front desk at nine." },
      { speaker: "Receptionist", text: "Great. Please take a seat and wait for Mr. Minh." },
    ],
    "Nói hai thứ bạn làm mỗi ngày và một quy định nhóm của bạn làm. Hỏi đồng nghiệp về thói quen của họ."),
  lesson("present-continuous", "Present Continuous · Hiện tại tiếp diễn",
    ["+ S + am/is/are + V-ing.", "− S + am/is/are + not + V-ing.", "? Am/Is/Are + S + V-ing?"],
    ["Việc đang xảy ra|I am making lunch right now.", "Việc tạm thời quanh hiện tại|We are working from home this week.", "Lịch hẹn đã sắp xếp|We are meeting the client at two tomorrow."],
    [
      "Listen at the door|The children ___ a song right now.|are singing|sing yesterday|is singing",
      "A call in progress|I ___ to a client right now.|am talking|talked yesterday|is talking",
      "A temporary arrangement|This week she ___ with another team.|is working|are working|work",
      "A booked meeting|We ___ the client at three tomorrow. The room is booked.|are meeting|is meeting|met yesterday",
      "A test in progress|Our team ___ the new form right now.|is testing|are test|test yesterday",
      "Say what you are not doing now|I ___ the report right now.|am not editing|do not editing|not edit",
      "Ask about a call in progress|___ they speaking to the client now?|Are|Do|Did",
      "Ask what is happening|What ___ he doing right now?|is|does|are",
      "Two people are at work now|Mia and Linh ___ the same file.|are checking|is checking|checking",
      "Correct the verb for a change in progress|The number of calls ___ this week.|is rising|are rising|rise",
    ],
    "Say what you are doing now and what your team is working on this week. Mention one meeting already arranged.",
    [
      "Mô tả việc đang xảy ra tại thời điểm nói.",
      "Nói về việc tạm thời diễn ra quanh hiện tại.",
      "Nói về lịch hẹn đã sắp xếp trong tương lai gần.",
    ],
    [
      "Không dùng cho thói quen lâu dài (dùng Present Simple).",
      "Không dùng với động từ không thể nhìn thấy được như know, believe, want (dùng Present Simple).",
    ],
    [
      { wrong: "I am knowing the answer.", right: "I know the answer.", reason: "Know là động thể trạng, không dùng thì tiếp diễn." },
      { wrong: "She are working now.", right: "She is working now.", reason: "Với she, dùng is + V-ing." },
      { wrong: "They is waiting.", right: "They are waiting.", reason: "Với they, dùng are + V-ing." },
    ],
    [
      { speaker: "Colleague A", text: "What are you doing right now?" },
      { speaker: "Colleague B", text: "I am finishing the report. The client needs it by 5 p.m." },
      { speaker: "Colleague A", text: "OK. We are meeting the client at two tomorrow, right?" },
    ],
    "Nói bạn đang làm gì và nhóm bạn đang làm dự án gì tuần này. Ném đến một cuộc hẹn đã sắp xếp."),
  lesson("present-perfect", "Present Perfect · Hiện tại hoàn thành",
    ["+ S + have/has + V3.", "− S + have/has + not + V3.", "? Have/Has + S + V3? Dùng since + mốc hoặc for + khoảng."],
    ["Kinh nghiệm đến hiện tại|Have you ever worked with this team?", "Kết quả liên quan hiện tại|I have finished the report, so you can read it now.", "Việc kéo dài đến hiện tại|She has worked here since June."],
    [
      "Experience at any time up to now|I ___ that city twice.|have visited|has visited|have visit",
      "Ask about experience|___ you ever used this tool?|Have|Has|Are",
      "A result you can share now|We ___ the file. Here is the link.|have sent|has sent|have send",
      "A work update|She ___ the change, so you can try it now.|has made|have made|has make",
      "Still working there|I have worked here ___ March.|since|for|during",
      "Still working together|They have worked together ___ four years.|for|since|at",
      "The report is still open|I ___ the report yet.|have not finished|has not finished|have not finish",
      "Ask for the current status|___ the client seen your reply yet?|Has|Have|Did yesterday",
      "Correct the past participle|He has ___ a short guide.|written|wrote|write",
      "A finished event yesterday uses a different tense|I ___ the file yesterday.|sent|have sent|has sent",
    ],
    "Give a team update. Say what you have finished, what you have not done yet, and how long you have worked on the task.",
    [
      "Nói về kinh nghiệm hoặc việc đã làm đến thời điểm nói.",
      "Nói về kết quả còn liên quan đến hiện tại.",
      "Nói về việc bắt đầu trong quá khứ và vẫn tiếp tục đến nay.",
    ],
    [
      "Không dùng với thời điểm quá khứ đã kết thúc như yesterday, last week (dùng Past Simple).",
      "Không dùng for/since sai cách: since + mốc bắt đầu, for + khoảng thời gian.",
    ],
    [
      { wrong: "I have seen that movie yesterday.", right: "I saw that movie yesterday.", reason: "Yesterday là thời điểm kết thúc, dùng Past Simple." },
      { wrong: "She has worked here for 2020.", right: "She has worked here since 2020.", reason: "Dùng since với mốc thời gian, for với khoảng thời gian." },
      { wrong: "I have been here for three hours ago.", right: "I have been here for three hours.", reason: "Không dùng ago với Present Perfect." },
    ],
    [
      { speaker: "Manager", text: "Have you finished the report?" },
      { speaker: "Staff", text: "Yes, I have just sent it to the client." },
      { speaker: "Manager", text: "Great. How long have you worked on it?" },
    ],
    "Báo cáo nhóm: nói những gì bạn đã xong, chưa làm, và bao lâu bạn làm task đó."),
  lesson("past-simple", "Past Simple · Quá khứ đơn",
    ["+ S + V2/-ed. Với be: was/were.", "− S + did not + V. Với be: was/were + not.", "? Did + S + V? Với be: Was/Were + S?"],
    ["Việc đã xong ở thời điểm quá khứ|I called her yesterday.", "Chuỗi việc trong một câu chuyện|The form failed, so we opened the old one.", "Trạng thái quá khứ|The office was quiet on Friday."],
    [
      "A finished time yesterday|I ___ the report yesterday.|sent|send|have sent",
      "A trip last month|We ___ to the coast last month.|went|go|have gone",
      "A regular verb in a completed event|She ___ work at six last night.|finished|finish|has finished",
      "Tell the first action in a story|The screen ___ while I was on the bus.|went dark|go dark|has gone dark",
      "What happened after the call ended|We ___ the plan after the call.|changed|change|have change",
      "Say what did not happen yesterday|He did not ___ the client yesterday.|call|called|calls",
      "Ask about a closed task|Did you ___ the file last night?|see|saw|seen",
      "Locate a person yesterday|Where ___ Maya yesterday afternoon?|was|is|were",
      "A past state with plural subject|They ___ at home on Sunday.|were|was|are",
      "Correct the verb after did|What did your team ___ on Friday?|decide|decided|decides",
    ],
    "Tell a colleague what went wrong yesterday, what you did next and how the situation ended.",
    [
      "Nói về hành động đã kết thúc ở một thời điểm cụ thể trong quá khứ.",
      "Nói về chuỗi sự kiện trong quá khứ.",
    ],
    [
      "Không dùng với thời điểm chưa kết thúc như today, this week (dùng Present Perfect).",
      "Không dùng V2 sau did (dùng động từ nguyên mẫu).",
    ],
    [
      { wrong: "I have gone to Japan last summer.", right: "I went to Japan last summer.", reason: "Last summer là thời điểm kết thúc, dùng Past Simple." },
      { wrong: "Did you saw the film?", right: "Did you see the film?", reason: "Sau did, dùng động từ nguyên mẫu." },
      { wrong: "She was not at home yesterday.", right: "She was not at home yesterday.", reason: "Câu này đúng, nhưng các học viên thường viết sai thành 'did not was'." },
    ],
    [
      { speaker: "Colleague A", text: "What happened yesterday?" },
      { speaker: "Colleague B", text: "The server crashed, so I called the IT team and we fixed it." },
      { speaker: "Colleague A", text: "Good. Is everything working now?" },
    ],
    "Kể với đồng nghiệp về chuyện hôm qua: gì đã sai, bạn làm gì, và tình huống kết thúc thế nào."),
  lesson("future-will", "Future Simple · Will",
    ["+ S + will + V nguyên mẫu.", "− S + will not (won’t) + V.", "? Will + S + V?"],
    ["Quyết định ngay khi nói|The phone is ringing. I will get it.", "Đề nghị hoặc lời hứa|I will help you with the report.", "Dự đoán dựa trên nhận định|I think the new flow will save time."],
    [
      "Decide when you hear the phone|I ___ get it.|will|am|did",
      "Offer help after hearing the news|I ___ help you carry those boxes.|will|was|have",
      "Make a promise|I will ___ you before lunch.|call|calls|called",
      "Give a prediction|I think the change ___ save time.|will|has|did",
      "Make a negative promise|I ___ share the file outside the team.|will not|have not to|am not to",
      "Ask a colleague about a future action|___ you send me the notes?|Will|Has|Was",
      "Fix the verb after will|We will ___ the cost tomorrow.|check|checks|checking",
      "Fix the negative form|It ___ take long, I think.|won’t|will not to|will doesn’t",
      "Respond now to a client question|No one has answered yet. I ___ reply.|will|have|was",
      "Predict a result next week|Do you think sales will ___ next week?|rise|rose|rises",
    ],
    "A teammate has just found a problem. Offer one action, make one promise and predict the result.",
    [
      "Quyết định ngay khi đang nói.",
      "Lời hứa, đề nghị giúp đỡ.",
      "Dự đoán dựa trên ý kiến cá nhân.",
    ],
    [
      "Không dùng cho kế hoạch đã có từ trước (dùng be going to).",
      "Không dùng với dấu hiệu hiện tại dễ thấy (dùng be going to).",
    ],
    [
      { wrong: "I will call you tomorrow, OK?", right: "I will call you tomorrow. OK?", reason: "Will dùng cho dự đoán/hứa, không phải lời mời gián tiếp." },
      { wrong: "She wills help us.", right: "She will help us.", reason: "Sau will, dùng động từ nguyên mẫu, không thêm -s." },
      { wrong: "Will you to help me?", right: "Will you help me?", reason: "Không dùng to sau will." },
    ],
    [
      { speaker: "Colleague A", text: "The printer is broken." },
      { speaker: "Colleague B", text: "I will call the technician right now." },
      { speaker: "Colleague A", text: "Thanks. I think the meeting will start soon." },
    ],
    "Một đồng nghiệp vừa phát hiện vấn đề. Đề xuất một hành động, hứa một hẹn và dự đoán kết quả."),
  lesson("going-to", "Be going to · Kế hoạch và dấu hiệu",
    ["+ S + am/is/are + going to + V.", "− S + am/is/are + not + going to + V.", "? Am/Is/Are + S + going to + V?"],
    ["Dự định đã có|I am going to cook dinner tonight.", "Kế hoạch đã quyết định ở chỗ làm|We are going to test the new form next week.", "Dự đoán từ dấu hiệu hiện tại|Look at those clouds. It is going to rain."],
    [
      "A decision made last night|I ___ going to cook tonight.|am|is|are",
      "The lead has already made a plan|She ___ going to call the client.|is|am|are",
      "A plan agreed last week|We ___ test the new flow on Monday.|are going to|is going to|have gone to",
      "Look up at the dark clouds|It is going to ___.|rain|raining|rains",
      "A box is about to fall|That box ___ fall off the table.|is going to|are going to|has going to",
      "A plan you rejected|We ___ going to change the date.|are not|not are|do not",
      "Ask about existing plans|___ they going to work here on Monday?|Are|Do|Will",
      "Correct agreement|Both teams ___ going to join.|are|is|am",
      "Correct the verb after going to|He is going to ___ dinner.|make|making|makes",
      "Check the previously agreed plan|Is she going to ___ the client today?|see|sees|saw",
    ],
    "Explain a plan you made yesterday, one thing you are not going to do, and one prediction from something you can see.",
    [
      "Nói về kế hoạch đã có từ trước lúc nói.",
      "Dự đoán dựa trên dấu hiệu hiện tại có thể nhìn thấy.",
    ],
    [
      "Không dùng cho quyết định ngay lúc nói (dùng will).",
      "Không dùng when be sai cách: am/is/are + going to + V.",
    ],
    [
      { wrong: "I am going to to call him.", right: "I am going to call him.", reason: "Chỉ dùng going to một lần, không cần to sau going to." },
      { wrong: "She are going to leave.", right: "She is going to leave.", reason: "Với she, dùng is + going to." },
      { wrong: "I going to start work.", right: "I am going to start work.", reason: "Phải chia be: am/is/are." },
    ],
    [
      { speaker: "Colleague A", text: "What are you going to do this weekend?" },
      { speaker: "Colleague B", text: "I am going to visit my grandparents. How about you?" },
      { speaker: "Colleague A", text: "I am going to finish my report on Saturday." },
    ],
    "Giải thích kế hoạch bạn hôm qua, một thứ bạn không làm, và một dự đoán từ những gì bạn thấy."),
];

export const b2Grammar = [
  lesson("conditionals", "Conditionals · Điều kiện và rủi ro",
    ["Sự thật: If + hiện tại đơn, hiện tại đơn.", "Có thể xảy ra: If + hiện tại đơn, will + V.", "Giả định hiện tại: If + quá khứ đơn, would + V.", "Giả định quá khứ: If + had + V3, would have + V3."],
    ["Quy tắc chung|If you heat ice, it melts.", "Rủi ro có thật|If the test fails, we will keep the old form.", "Giả định để đề xuất|If I were the client, I would ask for a shorter report.", "Nhìn lại việc đã xảy ra|If we had called earlier, we would have caught the train."],
    [
      "A rule that is always true|If water reaches its freezing point, it ___.|freezes|would freeze yesterday|had frozen",
      "A real risk tomorrow|If the test ___, we will keep the old form.|fails|will fail|had failed",
      "A real offer|If you send the file today, I ___ it tomorrow.|will check|would have checked|checked",
      "A suggestion from the client's point of view|If I ___ the client, I would ask for an example.|were|will be|had been",
      "An imaginary situation now|If we had more space, we ___ another table.|would add|will add|had added",
      "A past situation that cannot change|If they ___ the link earlier, we would have joined.|had sent|send|will send",
      "A missed chance yesterday|If I had left earlier, I ___ the train.|would have caught|will catch|would catch now",
      "Explain a simple system rule|If a user enters a wrong code, the app ___ a message.|shows|would have showed|had show",
      "Plan for a real delay|If the supplier is late tomorrow, we ___ the meeting.|will move|would have moved|had moved",
      "Correct a hypothetical result|If I knew the answer, I ___ tell you.|would|would have|had",
    ],
    "Explain a real project risk and your backup plan. Then say what you would do with more time and what you would have changed last week.",
    [
      "Zero: quy luật luôn đúng (If + hiện tại đơn, hiện tại đơn).",
      "First: điều có thể xảy ra (If + hiện tại đơn, will + V).",
      "Second: giả định hiện tại không thực tế (If + QKĐ, would + V).",
      "Third: hối hận về quá khứ (If + had + V3, would have + V3).",
    ],
    [
      "Không đặt will trong mệnh đề if (sai: If you will send...).",
      "Không trộn thì giữa các loại câu điều kiện.",
    ],
    [
      { wrong: "If he will come, I will tell him.", right: "If he comes, I will tell him.", reason: "Không dùng will trong mệnh đề if." },
      { wrong: "If I was you, I would go.", right: "If I were you, I would go.", reason: "Giả định dùng were cho tất cả chủ ngữ." },
      { wrong: "If we had known, we will come.", right: "If we had known, we would have come.", reason: "Third conditional dùng would have + V3." },
    ],
    [
      { speaker: "Manager", text: "If the server goes down, what will we do?" },
      { speaker: "Staff", text: "We will switch to the backup server." },
      { speaker: "Manager", text: "And if we had known earlier, what would you have done?" },
    ],
    "Giải thích một rủi ro dự án thực tế và dự phòng. Nói bạn sẽ làm gì nếu có thêm thời gian và gì bạn sẽ thay đổi tuần trước."),
  lesson("passive", "Passive Voice · Nói về quy trình",
    ["S nhận hành động + be chia theo thì + V3.", "Hiện tại: am/is/are + V3. Quá khứ: was/were + V3.", "Tương lai: will be + V3. Hoàn thành: has/have been + V3.", "Dùng by + tác nhân khi người thực hiện quan trọng."],
    ["Quy trình định kỳ|Orders are checked before they are sent.", "Kết quả đã xảy ra|The report was sent yesterday.", "Cam kết ở tương lai|The form will be reviewed on Friday.", "Cập nhật kết quả hiện tại|The issue has been fixed."],
    [
      "Explain a regular process|Each order ___ before it is sent.|is checked|checks|is check",
      "Explain a plural process|The files ___ every night.|are copied|is copied|are copy",
      "Share the result of yesterday's action|The email ___ yesterday.|was sent|is send|were sent",
      "Talk about two past actions|The orders ___ at noon.|were checked|was checked|were check",
      "A future step in a plan|The report ___ tomorrow.|will be reviewed|will reviewed|will be review",
      "Explain the latest result|The issue ___, so you can try again.|has been fixed|has fixed|is been fixed",
      "A negative rule for a system|Work files ___ with guests.|are not shared|is not shared|do not shared",
      "Ask about a known past action|___ the file sent yesterday?|Was|Did|Has",
      "Name the person responsible|The note was written ___ the team lead.|by|with|at",
      "Correct the main verb in passive voice|The final copy will be ___.|saved|saving|save",
    ],
    "Explain three steps a request goes through. Say what was done yesterday and what will be checked tomorrow.",
    [
      "Dùng khi muốn nhấn vào người/vật nhận hành động, không quan trọng ai làm.",
      "Mô tả quy trình, quy định hay kết quả hành động.",
    ],
    [
      "Không dùng bị động khi người thực hiện là thông tin quan trọng và cần nêu rõ.",
      "Không dùng bị động với động từ không thể bị động như happen, seem.",
    ],
    [
      { wrong: "The report was wrote by John.", right: "The report was written by John.", reason: "Sau was/were, dùng V3 (past participle)." },
      { wrong: "The email is send yesterday.", right: "The email was sent yesterday.", reason: "Quá khứ dùng was/were + V3." },
      { wrong: "People are respected the manager.", right: "The manager is respected by people.", reason: "Bị động: S nhận hành động + be + V3." },
    ],
    [
      { speaker: "Team Lead", text: "How are orders handled?" },
      { speaker: "Staff", text: "Each order is checked before it is sent to the customer." },
      { speaker: "Team Lead", text: "Was the issue fixed yesterday?" },
    ],
    "Giải thích ba bước một yêu cầu trải qua. Nói gì đã làm hôm qua và gì sẽ được kiểm tra ngày mai."),
  lesson("relatives", "Relative Clauses · Giải thích và nói vòng",
    ["Người: danh từ + who/that + mệnh đề.", "Vật: danh từ + which/that + mệnh đề.", "Nơi: danh từ chỉ nơi + where + S + V.", "Thông tin bổ sung giữa dấu phẩy: who/which, không dùng that."],
    ["Xác định người|This is the person who checks new orders.", "Mô tả vật khi quên từ|It is a tool that you use to open a bottle.", "Mô tả nơi|This is the room where we test new ideas.", "Bổ sung thông tin|Our old system, which we still use, saves a daily copy."],
    [
      "Identify a person|She is the person ___ takes calls.|who|where|what",
      "Identify a tool|It is a tool ___ opens bottles.|that|where|what",
      "Identify a place|This is the room ___ we meet.|where|what|who",
      "Add extra information about a person|Mia, ___ runs the team, will join us.|who|that|where",
      "Add extra information about a system|The system, ___ we bought last year, saves time.|which|that|where",
      "Explain an unfamiliar thing|It is a thing ___ you use to cut paper.|that|who|where",
      "Describe where you study|This is the place ___ I study after work.|where|who|what",
      "Identify a colleague|I need the person ___ wrote the note.|who|which|where",
      "Add detail about a file|The file, ___ is on my desk, contains the notes.|which|who|that",
      "Correct a clause that repeats its subject|The app that ___ orders is new.|tracks|it tracks|tracking",
    ],
    "Describe a person, a place and a tool from work without naming them. Give your listener enough information to work out each answer.",
    [
      "Who/that dùng cho người; which/that dùng cho vật; where dùng cho nơi.",
      "Mệnh đề không xác định dùng dấu phẩy, không dùng that.",
    ],
    [
      "Không dùng that cho mệnh đề bổ sung (không xác định) giữa dấu phẩy.",
      "Không lặp chủ ngữ trong mệnh đề quan hệ.",
    ],
    [
      { wrong: "The person who he called me is my boss.", right: "The person who called me is my boss.", reason: "Không lặp chủ ngữ 'he' sau who khi who là chủ ngữ." },
      { wrong: "This is the place which I work.", right: "This is the place where I work.", reason: "Dùng where cho nơi chốn." },
      { wrong: "The book, that I read, was good.", right: "The book, which I read, was good.", reason: "Mệnh đề bổ sung dùng which, không dùng that." },
    ],
    [
      { speaker: "Colleague A", text: "Who is that person?" },
      { speaker: "Colleague B", text: "That's the person who checks new orders every morning." },
      { speaker: "Colleague A", text: "And where is the meeting room?" },
    ],
    "Mô tả một người, một nơi và một công cụ từ công việc mà không gọi tên. Đưa đủ thông tin để người nghe đoán được."),
  lesson("connectors", "Connectors · Tương phản, mục đích và kết quả",
    ["Although / Even though + S + V, S + V.", "S + V, whereas + S + V để đối chiếu.", "S + V + so that + S + can/could/will + V.", "S + V. As a result, S + V."],
    ["Nhượng bộ|Although the screen is small, the form is easy to use.", "Nhượng bộ mạnh|Even though the call was long, we finished on time.", "Đối chiếu|Sales needs a weekly report, whereas support needs a daily one.", "Mục đích|I added a note so that new users can find the button.", "Hệ quả|The link expired. As a result, nobody could open the file."],
    [
      "A surprising fact|___ it was raining, we walked to the café.|Although|So that|As a result",
      "Strong contrast|___ the team had very little time, it finished the work.|Even though|So that|As a result",
      "Compare two teams|Sales needs a weekly view, ___ support wants daily updates.|whereas|so that|as a result",
      "Explain a purpose|I added a note ___ people could find the button.|so that|whereas|even though",
      "Explain a consequence|The file was too big. ___, it could not be sent.|As a result|Although|So that",
      "Give the reason for a helpful action|I spoke slowly ___ everyone could follow the steps.|so that|as a result|whereas",
      "Compare two plans|Plan A costs more, ___ Plan B takes more time.|whereas|so that|as a result",
      "Connect surprising facts|___ the price went up, people still bought it.|Although|So that|As a result",
      "Move from cause to outcome|The report was late. ___, the team had to wait.|As a result|Whereas|Even though",
      "Correct double conjunctions|Although the screen is small, ___ easy to read.|it is|but it is|so that it is",
    ],
    "Compare two ways to solve a work problem. Give one contrast, two reasons for your choice, and a likely result.",
    [
      "Although/even though: nhượng bộ, điều trái với kết quả.",
      "Whereas: đối chiếu hai ý khác nhau.",
      "So that: mục đích (đi với can/could/will).",
      "As a result: kết quả từ một nguyên nhân.",
    ],
    [
      "Không dùng but sau Although trong cùng câu.",
      "Không dùng so that cho kết quả ngẫu nhiên (dùng as a result).",
    ],
    [
      { wrong: "Although it rained, but we went out.", right: "Although it rained, we went out.", reason: "Không dùng both although và but." },
      { wrong: "I spoke slowly so that everyone followed.", right: "I spoke slowly so that everyone could follow.", reason: "So that đi với modal như could." },
      { wrong: "He was late. Whereas he missed the bus.", right: "He was late. As a result, he missed the bus.", reason: "As a result dùng cho kết quả, whereas dùng cho đối chiếu." },
    ],
    [
      { speaker: "Colleague A", text: "Why did you choose Plan A?" },
      { speaker: "Colleague B", text: "Plan A costs more, whereas Plan B takes too long. As a result, we chose Plan A." },
      { speaker: "Colleague A", text: "I see. Although it costs more, it saves time." },
    ],
    "So sánh hai cách giải quyết vấn đề công việc. Đưa một điểm đối chiếu, hai lý do và kết quả có thể xảy ra."),
  lesson("hedging", "Hedging & Reported Ideas · Nêu ý và thuật lại",
    ["It seems that + S + V để nhận định dè dặt.", "What I mean is (that) + S + V để giải thích lại.", "From my point of view, + S + V để nêu góc nhìn.", "S + said + (that) + mệnh đề hoặc told + người + (that) + mệnh đề.", "Điều chỉnh đại từ và thì theo thời điểm. Có thể giữ thì nếu sự việc vẫn đúng."],
    ["Nhận định lịch sự|It seems that some users need more time.", "Giải thích rõ ý|What I mean is that users can save their work and return later.", "Nêu góc nhìn cá nhân|From my point of view, the short form is easier to use.", "Thuật lại một lời nói|The client said that the old plan was too slow.", "Thuật lại cho người nghe cụ thể|Mina told me that she needed the file that day."],
    [
      "Avoid sounding too certain|___ the team needs an extra day.|It seems that|What seems is|From my point is",
      "Explain what you meant|___ that we can review the change later.|What I mean is|What I mean are|From my point of view is",
      "Introduce your own opinion|___, the second plan costs less.|From my point of view|From my view of point|It seems from that",
      "Report a comment without an indirect object|The client ___ that the plan was too slow.|said|told|asked me to",
      "Report a comment with an indirect object|The client ___ me that the date had changed.|told|said|told to",
      "Report a statement about the past|On Friday she said she ___ tired that morning.|was|are|be",
      "Correct the verb after a subject in a hedge|It ___ that this option would save time.|seems|seem|seeming",
      "Clarify a technical point|What I mean ___ that the app keeps a copy.|is|are|does",
      "Correct word order after said|He said that ___ ready.|the file was|was the file|the file being",
      "Report a need someone expressed yesterday|She told me that she ___ more time.|needed|need|needing",
    ],
    "Report two things a client said. Disagree gently about one point and explain what you mean in everyday words.",
    [
      "It seems/appears that: nhận định thận trọng.",
      "What I mean is that: giải thích lại ý tưởng.",
      "From my point of view: nêu ý kiến cá nhân.",
      "Said/told: thuật lại lời người khác nói.",
    ],
    [
      "Không dùng tell mà không có người nghe (sai: She told that...).",
      "Không giữ thì sai khi thuật lại lời nói ở quá khứ.",
    ],
    [
      { wrong: "She told that she was tired.", right: "She said that she was tired. / She told me that she was tired.", reason: "Tell cần có người nghe (told me)." },
      { wrong: "He said me that he was busy.", right: "He told me that he was busy. / He said that he was busy.", reason: "Say không dùng với người nghe trực tiếp." },
      { wrong: "It seem that he is right.", right: "It seems that he is right.", reason: "It là số ít, động từ phải chia seems." },
    ],
    [
      { speaker: "Client", text: "The old plan was too slow." },
      { speaker: "Staff", text: "It seems that some users need more time. What I mean is that we should simplify the steps." },
      { speaker: "Client", text: "From my point of view, the short form is better." },
    ],
    "Thuật lại hai điều khách hàng nói. Bất đồng nhẹ về một điểm và giải thích ý bạn bằng lời thường dùng."),
];

const extraQuestions: Record<string, string[]> = {
  "present-simple": [
    "A routine|Our manager ___ the schedule every Monday.|checks|check|is checking",
    "A general truth|Water ___ at 100°C.|boils|boil|is boiling",
    "A negative habit|Lan ___ coffee in the evening.|does not drink|do not drink|is not drink",
    "Ask about a weekly routine|___ your colleagues work on Fridays?|Do|Does|Are",
    "A regular service|The shop ___ at 8 a.m. on weekdays.|opens|open|is opening",
    "A fact about two teammates|Both designers ___ the same software.|use|uses|is using",
    "A weekly team routine|We ___ the project every Tuesday.|review|||fill",
    "A usual commute|He ___ the bus to work.|takes|||fill",
    "A negative preference|I ___ spicy food.|do not eat|||fill",
    "Ask about someone's job|Where ___ your sister work?|does|||fill",
    "A repeated action|The app ___ users a reminder each morning.|sends|||fill",
    "A fixed timetable|The last train ___ at 11:30.|leaves|||fill",
  ],
  "present-continuous": [
    "An action happening now|The chef ___ dinner at the moment.|is preparing|prepares every day|are preparing",
    "Two people on a call|They ___ the new design right now.|are discussing|is discussing|discussed yesterday",
    "A temporary living arrangement|I ___ with my cousin this month.|am staying|stay every month|is staying",
    "A question about the current activity|What ___ the students doing now?|are|do|is",
    "A scheduled arrangement|We ___ the doctor at 10 tomorrow; it is booked.|are seeing|see yesterday|is seeing",
    "An action not happening now|She ___ to music at the moment.|is not listening|does not listening|are not listen",
    "Describe the scene now|The children ___ in the garden.|are playing|||fill",
    "A temporary work change|This week, Minh ___ from home.|is working|||fill",
    "A question during a meeting|___ you taking notes right now?|Are|||fill",
    "An arrangement for tonight|I ___ dinner with my manager tonight.|am having|||fill",
    "A changing situation|The days ___ longer as spring begins.|are getting|||fill",
    "A call in progress|Sorry, I cannot talk. I ___ to a customer.|am speaking|||fill",
  ],
  "present-perfect": [
    "An unfinished task with a result now|I ___ the draft, so you can review it.|have finished|finished yesterday|has finish",
    "Ask about life experience|___ she ever visited Singapore?|Has|Have|Did",
    "A task not completed up to now|They have not ___ the booking yet.|confirmed|confirm|confirming",
    "A duration continuing now|Nora has lived here ___ 2021.|since|for|during",
    "A period continuing now|We have known each other ___ a long time.|for|since|from",
    "A finished time in the past|He ___ his first job in 2020.|started|has started|has start",
    "A recent result|The team ___ three new members this month.|has hired|||fill",
    "An experience question|Have you ever ___ a presentation in English?|given|||fill",
    "A duration from a starting point|She has studied here ___ September.|since|||fill",
    "A duration measured in years|I have worked in sales ___ six years.|for|||fill",
    "A negative update|We ___ the final date yet.|have not decided|||fill",
    "A completed task with a present result|Someone has ___ the window; the room is cold.|opened|||fill",
  ],
  "past-simple": [
    "A completed action last night|I ___ my aunt after dinner yesterday.|called|call|have called",
    "A finished trip last summer|They ___ to Japan last summer.|flew|fly|have flown",
    "A question about a finished event|___ you see the new exhibition on Saturday?|Did|Do|Have",
    "A negative past action|We did not ___ the final version yesterday.|receive|received|receives",
    "A past state with one person|The meeting ___ shorter than expected.|was|were|is",
    "A past state with a plural subject|The streets ___ quiet last night.|were|was|are",
    "A sequence in yesterday's story|She ___ the email, then called the client.|read|||fill",
    "A completed action at a clear past time|We ___ the office early on Friday.|left|||fill",
    "A question about yesterday|Where ___ they have lunch yesterday?|did|||fill",
    "A regular verb in the past|The technician ___ the printer this morning.|repaired|||fill",
    "A negative past fact|He did not ___ the message until noon.|notice|||fill",
    "A past event with an irregular verb|My phone ___ during the train ride.|rang|||fill",
  ],
  "future-will": [
    "A decision made while speaking|The doorbell is ringing. I ___ it.|will answer|am answered|did answer",
    "Offer help now|That box looks heavy. I ___ you.|will help|am helping yesterday|have helped",
    "A prediction based on an opinion|I think the new route ___ time.|will save|saves yesterday|is save",
    "A promise not to share information|I ___ your personal details.|will not share|do not shared|am not share",
    "Ask about a future promise|___ you call me when you arrive?|Will|Do|Were",
    "Correct the verb after will|They will ___ us the results tomorrow.|send|sends|sending",
    "React to a sudden problem|We are out of milk. I ___ some on my way home.|will buy|||fill",
    "A prediction about the weather|I think it ___ later this evening.|will rain|||fill",
    "A promise to finish|I ___ the report before lunch, I promise.|will finish|||fill",
    "Ask what someone will do|What ___ you do after the course?|will|||fill",
    "A negative prediction|The change ___ make the page slower.|will not|||fill",
    "A spontaneous offer|You look tired. I ___ the dishes.|will wash|||fill",
  ],
  "going-to": [
    "A plan already made|We ___ visit our grandparents this weekend.|are going to|will to|are go to",
    "A plan for one person|Mai ___ apply for the new role.|is going to|are going to|is go to",
    "A prediction from visible evidence|Look at the full basket. It ___ fall.|is going to|will to|are going to",
    "A negative plan|I ___ stay up late tonight.|am not going to|do not going to|not am going to",
    "Ask about an existing plan|___ they going to move next month?|Are|Do|Will be",
    "Correct the verb after going to|He is going to ___ a new language.|learn|learning|learns",
    "A plan agreed last week|Our team ___ launch the update on Monday.|is going to|||fill",
    "A visible sign of rain|Those dark clouds show that it ___ soon.|is going to rain|||fill",
    "A negative intention|She ___ buy a car this year.|is not going to|||fill",
    "Ask about a plan|What ___ you going to cook tonight?|are|||fill",
    "A plan for more than one person|We ___ take the early train tomorrow.|are going to|||fill",
    "Evidence that someone is about to fall|Be careful! You ___ fall off that chair.|are going to|||fill",
  ],
  conditionals: [
    "A general scientific fact|If you mix red and blue, you ___ purple.|get|will got|would get yesterday",
    "A possible future problem|If the meeting runs late, I ___ you.|will text|would text yesterday|texted tomorrow",
    "An imaginary present situation|If she had more free time, she ___ a class.|would take|will take|would have took",
    "A regret about yesterday|If we had booked earlier, we ___ a table.|would have found|will find|would find now",
    "A real condition with a present result|If he ___ regularly, he will feel fitter.|exercises|will exercise|exercised yesterday",
    "A hypothetical suggestion|If I were you, I ___ the instructions again.|would read|will read|had read",
    "A general rule about plants|If plants do not get water, they ___.|die|||fill",
    "A possible offer tomorrow|If you need a ride, I ___ you at the station.|will meet|||fill",
    "An unreal present ability|If I spoke French, I ___ for that job.|would apply|||fill",
    "A past regret|If she had left on time, she ___ the bus.|would have caught|||fill",
    "A possible future plan|If it ___ tomorrow, we will play indoors.|rains|||fill",
    "A hypothetical change now|If they lived closer, we ___ them more often.|would visit|||fill",
  ],
  passive: [
    "A regular production process|Every package ___ before it leaves the factory.|is inspected|inspects|are inspected",
    "A completed action yesterday|The invitations ___ yesterday afternoon.|were sent|was sent|sent",
    "A planned future step|The new website ___ next month.|will be launched|will launch by it|will launched",
    "A recent result|The broken light ___, so the room is bright again.|has been replaced|has replaced|have been replace",
    "A negative workplace rule|Personal files ___ on public computers.|must not be stored|must not store|is not store",
    "Ask whether an action is complete|___ the forms been checked yet?|Have|Has|Did",
    "A routine security step|Each password ___ every few months.|is changed|||fill",
    "A past event with a plural subject|The roads ___ after the storm.|were blocked|||fill",
    "A scheduled future action|The results ___ on Friday.|will be announced|||fill",
    "A completed repair|The lift has ___, so it is working now.|been repaired|||fill",
    "Identify the person who did it|The portrait was painted ___ a local artist.|by|||fill",
    "A general rule about food|Fresh milk ___ in the refrigerator.|is kept|||fill",
  ],
  relatives: [
    "Identify the person who designed it|The engineer ___ designed the bridge won an award.|who|where|which",
    "Describe a device|A router is a device ___ connects computers to a network.|that|where|who",
    "Describe the place of an event|That is the café ___ we first met.|where|which|who",
    "Add extra information about a city|Da Nang, ___ is on the coast, attracts many visitors.|which|that|where",
    "Add extra information about a colleague|My manager, ___ lives nearby, walks to work.|who|that|which",
    "Choose a relative word for a location|The hotel ___ we stayed had a rooftop pool.|where|who|what",
    "Identify the person you spoke to|The woman ___ I spoke to was very helpful.|who|||fill",
    "Describe a tool by its use|This is the tool ___ opens the bottle.|that|||fill",
    "Describe a building's location|This is the school ___ my mother works.|where|||fill",
    "Add information about a non-essential thing|The old bridge, ___ was built in 1930, is still open.|which|||fill",
    "Identify the colleague who sent the file|I need the person ___ sent this attachment.|who|||fill",
    "Avoid repeating the subject|The website that ___ bookings is easy to use.|handles|||fill",
  ],
  connectors: [
    "A surprising contrast|___ she was nervous, she gave a clear presentation.|Although|Because of|As a result",
    "Compare two people's preferences|I prefer working at home, ___ my brother likes the office.|whereas|so that|as a result",
    "Explain why a note was added|We labelled the boxes ___ everyone could find their tools.|so that|whereas|although",
    "Show the outcome of a delay|The train was cancelled. ___, we took a taxi.|As a result|Even though|So that",
    "A contrast that did not stop the action|Even though the task was difficult, we ___ it on time.|finished|so that finished|as a result finished",
    "Choose the best link between two needs|The kitchen closes at six, ___ the café stays open late.|whereas|although|so that",
    "Explain the purpose of speaking slowly|I repeated the address ___ he could write it down.|so that|||fill",
    "Show the result of missing the bus|We missed the bus. ___, we arrived late.|As a result|||fill",
    "Contrast a small team and a large team|___ the first team is small, it works very quickly.|Although|||fill",
    "Compare two schedules|The morning shift starts at seven, ___ the evening shift starts at three.|whereas|||fill",
    "Choose the purpose connector|She wrote down the steps ___ she would not forget them.|so that|||fill",
    "Join a surprising fact|Even though it was cold, they ___ outside.|ate|||fill",
  ],
  hedging: [
    "Make a cautious estimate|It ___ that the update will take two days.|seems|seem|is seem",
    "Explain what you intended|What I mean ___ that we should test it first.|is|are|does",
    "Introduce a personal perspective|From my point of ___, the shorter route is safer.|view|think|opinion of",
    "Report someone's words without an object|The guide ___ that the museum closed at five.|said|told|asked",
    "Report someone's words to a listener|She ___ us that the room was ready.|told|said|spoke",
    "Report a past feeling|He said that he ___ worried about the result.|was|is|were",
    "A cautious observation|It ___ that customers prefer the simpler design.|appears|||fill",
    "Clarify an idea|What I mean ___ that nobody needs to rush.|is|||fill",
    "Report a message to a person|The receptionist ___ me that my package had arrived.|told|||fill",
    "Report a statement in the past|They said that they ___ the new office the day before.|visited|||fill",
    "Introduce an opinion politely|From my point of view, this option ___ more practical.|is|||fill",
    "Report one person's need|Nhi told me that she ___ an extra day.|needed|||fill",
  ],
};

for (const item of [...tenses, ...b2Grammar]) {
  const additions = extraQuestions[item.id];
  if (!additions) continue;
  item.questions.push(...additions.map((row, index): GrammarQuestion => {
    const [scene, frame, answer, first, second, mode] = row.split("|");
    const options = first && second ? [first, second] : [];
    if (options.length) options.splice(index % 3, 0, answer);
    return {
      scene,
      frame,
      answer,
      options,
      mode: mode === "fill" ? "fill" as const
        : mode === "correction" ? "correction" as const
          : mode === "completion" ? "completion" as const : "choice" as const,
      difficulty: index < 3 ? "easy" : index < 9 ? "medium" : "hard",
    };
  }));
}

const difficultyOrder: Record<GrammarDifficulty, number> = { easy: 0, medium: 1, hard: 2 };
const lessonExplanations: Record<string, string[]> = {
  "present-simple": [
    "Dùng cho thói quen, sự thật và lịch cố định. Các dấu hiệu thường gặp: every day, usually, on Fridays.",
    "Với he/she/it hoặc một người/vật, động từ thường thêm -s/-es. Với I/you/we/they, dùng động từ nguyên mẫu.",
    "Câu phủ định và câu hỏi dùng do/does + động từ nguyên mẫu: She does not work. Does she work? Không thêm -s lần nữa.",
  ],
  "present-continuous": [
    "Công thức là am/is/are + V-ing cho việc đang diễn ra hoặc tạm thời quanh hiện tại.",
    "Đảo am/is/are lên trước chủ ngữ khi hỏi; đặt not sau be khi phủ định.",
    "Không dùng do/does với thì này. So sánh: I work here every day (thói quen) và I am working here this week (tạm thời).",
  ],
  "present-perfect": [
    "Công thức have/has + V3 nối một việc trong quá khứ với hiện tại: trải nghiệm, kết quả còn liên quan hoặc việc kéo dài đến nay.",
    "Dùng since + mốc bắt đầu và for + khoảng thời gian. Yet thường xuất hiện trong câu hỏi/phủ định; just nói việc vừa mới xong.",
    "Không dùng present perfect với thời điểm quá khứ đã kết thúc như yesterday hoặc in 2020; khi đó dùng past simple.",
  ],
  "past-simple": [
    "Dùng cho hành động hoặc trạng thái đã kết thúc, thường có thời điểm rõ như yesterday, last week hoặc in 2020.",
    "Câu hỏi/phủ định dùng did + động từ nguyên mẫu: Did you go? / We did not go. Không dùng V2 sau did.",
    "Với be, dùng was cho I/he/she/it và were cho you/we/they; không thêm did vào câu hỏi với be.",
  ],
  "future-will": [
    "Will + động từ nguyên mẫu thường dùng cho quyết định ngay lúc nói, lời hứa, đề nghị và dự đoán theo suy nghĩ.",
    "Sau will không thêm -s, to hay -ing. Phủ định là will not/won't; câu hỏi đảo will lên trước chủ ngữ.",
    "Nếu kế hoạch đã có từ trước hoặc có dấu hiệu nhìn thấy, be going to thường rõ nghĩa hơn will.",
  ],
  "going-to": [
    "Be going to + động từ nguyên mẫu dùng cho dự định đã có trước lúc nói hoặc dự đoán dựa trên dấu hiệu hiện tại.",
    "Chia be theo chủ ngữ: I am, he/she/it is, you/we/they are. Giữ going to và động từ nguyên mẫu sau be.",
    "Phủ định đặt not sau be; câu hỏi đảo am/is/are lên trước chủ ngữ. Không dùng do/does.",
  ],
  conditionals: [
    "Zero conditional: If + hiện tại đơn, hiện tại đơn; dùng cho quy luật hoặc kết quả thường đúng.",
    "First conditional: If + hiện tại đơn, will + nguyên mẫu; không đặt will ngay trong mệnh đề if.",
    "Second conditional nói giả định hiện tại với would + nguyên mẫu; third conditional nhìn lại việc đã qua với if + had + V3, would have + V3.",
  ],
  passive: [
    "Dùng bị động khi muốn nhấn vào người/vật nhận hành động hoặc quy trình, thay vì người làm hành động.",
    "Công thức là be chia theo thì + V3: is checked, was sent, will be opened, has been fixed. Chủ ngữ số nhiều cần are/were.",
    "Dùng by + người làm khi thông tin đó hữu ích; nếu không quan trọng, có thể bỏ người làm.",
  ],
  relatives: [
    "Who/that nối thông tin về người; which/that nối thông tin về vật; where nối thông tin về nơi chốn.",
    "Mệnh đề xác định giúp người nghe biết chính xác ai/cái gì/nơi nào. Mệnh đề không xác định thêm thông tin và thường có dấu phẩy.",
    "Không lặp chủ ngữ trong mệnh đề quan hệ: The person who called, không phải The person who he called (khi who là chủ ngữ).",
  ],
  connectors: [
    "Although/even though + mệnh đề diễn tả điều trái với kết quả mong đợi; không nối thêm but trong cùng cấu trúc.",
    "Whereas đặt hai ý đối chiếu cạnh nhau. So that nêu mục đích và thường đi với can/could/will.",
    "As a result đứng trước kết quả. Dấu chấm hoặc dấu chấm phẩy giúp tách nguyên nhân và kết quả rõ ràng.",
  ],
  hedging: [
    "It seems/appears that giúp nêu nhận định thận trọng thay vì khẳng định quá chắc.",
    "What I mean is that dùng để nói lại cho rõ; From my point of view giới thiệu ý kiến cá nhân.",
    "Say + lời nói; tell + người nghe + lời nói. Trong lời kể ở quá khứ, thường lùi thì và đổi đại từ theo ngữ cảnh.",
  ],
};

for (const item of [...tenses, ...b2Grammar]) {
  item.questions.push(...(grammarExerciseExtensions[item.id] ?? []));
  item.questions.sort((left, right) => difficultyOrder[left.difficulty] - difficultyOrder[right.difficulty]);
  item.explanations = lessonExplanations[item.id] ?? [];
}

const layers = [
  { title: "Subject + Verb + Object", pattern: "Chủ ngữ → động từ → tân ngữ. Đổi dạng động từ khi chủ ngữ hoặc thì thay đổi." },
  { title: "Thêm trạng từ", pattern: "Trong câu trung tính, usually, never, always, sometimes, really và absolutely đứng trước động từ chính, sau chủ ngữ. Với am/is/are/was/were, đặt sau be. Sometimes cũng có thể đứng đầu hoặc cuối câu." },
  { title: "Thêm nơi chốn", pattern: "Dùng at cho địa điểm như một điểm hẹn, in cho khu vực hay không gian, on cho bề mặt, tầng hoặc một số cách nói cố định. Đặt cụm nơi chốn sau phần chính của câu." },
  { title: "Thêm giờ hoặc thời điểm", pattern: "Trật tự luyện: nơi chốn → thời điểm. Dùng at với giờ, in với các buổi như in the morning, và on với thứ hoặc ngày cụ thể." },
  { title: "Thêm ngày hoặc thứ", pattern: "Trật tự luyện: nơi chốn → giờ → ngày/thứ. Dùng on trước thứ hoặc ngày cụ thể. Tomorrow, yesterday và every Friday có thể dùng trực tiếp." },
];

const scenes = [
  ["Before work", "I", "usually", "drink", "tea", "at home", "at seven", "on Mondays"],
  ["A weekly work habit", "She", "always", "checks", "new orders", "in the office", "at nine", "on Fridays"],
  ["A bill the speaker avoids before lunch", "They", "never", "pay", "the bill", "at the front desk", "before noon", "on Tuesdays"],
  ["A support team's routine", "We", "sometimes", "answer", "calls", "on the second floor", "at eight", "on Thursdays"],
  ["A show the speaker enjoys a lot", "He", "really", "enjoys", "the show", "in the park", "in the evening", "on Saturdays"],
  ["A team and its weekly game", "They", "absolutely", "love", "the game", "at the park", "at four", "on Sundays"],
];

const layerSubjects: [string, boolean][] = [
  ["My sister", true],
  ["My brother", true],
  ["Our friends", false],
  ["The children", false],
  ["My family", true],
];

const layerActions = [
  ["Before breakfast", "drink", "drinks", "water", "at home", "at seven", "on Mondays", "usually"],
  ["At work", "check", "checks", "the list", "at work", "at nine", "on Fridays", "often"],
  ["After lunch", "read", "reads", "a book", "in the room", "at noon", "on Tuesdays", "sometimes"],
  ["At home", "call", "calls", "a friend", "by the door", "in the evening", "on Thursdays", "always"],
  ["Before dinner", "make", "makes", "lunch", "at home", "at one", "on Wednesdays", "usually"],
  ["On a free day", "clean", "cleans", "the room", "at home", "in the morning", "on Saturdays", "sometimes"],
  ["After work", "watch", "watches", "a show", "at home", "at eight", "on Sundays", "often"],
  ["In the morning", "write", "writes", "a note", "at work", "at ten", "on Mondays", "always"],
  ["At the weekend", "visit", "visits", "family", "in town", "in the afternoon", "on weekends", "sometimes"],
  ["On a quiet day", "take", "takes", "a walk", "in the park", "at six", "on Fridays", "usually"],
] as const;

const difficultyAt = (index: number): GrammarDifficulty => index < 15 ? "easy" : index < 35 ? "medium" : "hard";

export const sentenceLayers = layers.map((layer, index) => {
  const base = [
    ...scenes.map(([cue, subject, adverb, verb, object, place, time, day]) => ({
      cue,
      chunks: [subject, ...(index >= 1 ? [adverb] : []), verb, object, ...[place, time, day].slice(0, Math.max(0, index - 1))],
    })),
    ...(index === 1 ? [
      { cue: "After the call", chunks: ["Mia", "is", "very", "happy"] },
      { cue: "At home last night", chunks: ["The room", "was", "very", "warm"] },
    ] : []),
  ];
  const generated = layerSubjects.flatMap(([subject, singular]) => layerActions.map(
    ([cue, verb, singularVerb, object, place, time, day, adverb]) => ({
      cue,
      chunks: [
        subject,
        ...(index >= 1 ? [adverb] : []),
        singular ? singularVerb : verb,
        object,
        ...[place, time, day].slice(0, Math.max(0, index - 1)),
      ],
    }),
  ));
  const exercises: SentenceLayerExercise[] = [...base, ...generated]
    .slice(0, 50)
    .map((exercise, exerciseIndex) => ({ ...exercise, difficulty: difficultyAt(exerciseIndex) }));
  return { ...layer, exercises };
});

export function arrangeChunks(chunks: string[]) {
  return chunks.map((_, i) => chunks.length - 1 - i);
}

export function completedSentence(frame: string, answer: string) {
  return frame.replace("___", answer);
}

export function normalizeGrammarAnswer(answer: string) {
  return answer.toLowerCase().replace(/[.,!?;:]/g, "").trim().replace(/\s+/g, " ");
}
