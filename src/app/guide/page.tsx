import Link from "next/link";

const guides = [
  {
    title: "AI Speaking",
    href: "/ai-speaking",
    steps: [
      "Chọn chủ đề, trình độ A2/B1/B2 và một trong hai chế độ.",
      "Nhấn mic, nói câu và nhấn Dừng. Bản ghi tự lưu; chữ tạm/final hoặc ô sửa sẽ xuất hiện.",
      "Luyện thường: tự đối chiếu, sao chép bản chép hoặc lệnh AI. Luyện với AI: nhận góp ý và lưu mục vào Sổ tay.",
      "Hoàn thành đủ 5 câu để xem tóm tắt và lịch ôn buổi hôm nay.",
    ],
  },
  {
    title: "Talk Picture",
    href: "/picture-talk",
    steps: ["Chọn một tình huống hoặc bức ảnh.", "Mô tả người, vật, hành động và quan hệ.", "Thêm lý do hoặc so sánh để câu nói tự nhiên hơn."],
  },
  {
    title: "Free Talk AI",
    href: "/conversation",
    steps: ["Chọn chủ đề hoặc tình huống gần gũi.", "Trả lời câu hỏi bằng 2–4 câu ngắn.", "Tiếp tục hội thoại thay vì viết kịch bản trước."],
  },
  {
    title: "Shadowing",
    href: "/shadowing",
    steps: ["Nghe câu mẫu một lần để nắm nhịp.", "Nhại lại bằng giọng của bạn, chú ý âm cuối.", "Lặp lại khi cần rồi tự kể lại không nhìn mẫu."],
  },
  {
    title: "Cụm từ phản xạ",
    href: "/flashcards",
    steps: ["Nhìn tình huống/gợi ý tiếng Anh và bật mic.", "Nói câu cần bật ra, dùng phao tiếng Việt chỉ khi cần.", "Chọn Chưa nhớ/Còn chậm/Bật ra để cập nhật lịch ôn."],
  },
  {
    title: "Từ vựng",
    href: "/vocabulary",
    steps: ["Xem từ, phiên âm và nghe phát âm.", "Lật thẻ hoặc nhấp vùng ngoài nút để xem nghĩa và ví dụ.", "Dùng danh sách đã biết/chưa biết để ôn đúng phần còn yếu."],
  },
  {
    title: "Ngữ pháp nói",
    href: "/spoken-grammar",
    steps: ["Chọn một chủ điểm đang cần dùng.", "Xem công thức và ví dụ gắn với tình huống.", "Làm bài và nói lại câu bằng lời của bạn."],
  },
  {
    title: "Reading",
    href: "/reading",
    steps: ["Chọn đoạn đọc phù hợp trình độ.", "Tìm ý chính và từ khóa, không dịch từng chữ.", "Trả lời câu hỏi rồi tự tóm tắt bằng lời."],
  },
];

export default function GuidePage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">HƯỚNG DẪN</p>
          <h1>Hướng dẫn sử dụng các chức năng</h1>
          <p className="lede">Cách mở, cách luyện và cách chuyển sang lượt học tiếp theo cho từng phần trong EnVi Speak.</p>
        </div>
      </section>

      <section className="guide-grid" aria-label="Danh sách hướng dẫn chức năng">
        {guides.map((guide) => (
          <article className="sentence-card guide-card" key={guide.href}>
            <h2>{guide.title}</h2>
            <ol>
              {guide.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
            <Link className="button button-primary" href={guide.href}>Mở {guide.title}</Link>
          </article>
        ))}
      </section>

      <section className="sentence-card guide-review">
        <h2>Cách lập lượt học hiệu quả</h2>
        <p>Chọn 1 chủ điểm ngữ pháp, ôn 10 từ/cụm mới, rồi dành phần còn lại để nói chủ động hoặc shadow một đoạn ngắn.</p>
        <Link className="button button-outline" href="/study-plan">Xem tham khảo cách học</Link>
      </section>

      <section className="sentence-card guide-review">
        <h2>Ghi âm trong Brave, Edge hoặc trình duyệt hạn chế</h2>
        <p>Cho phép quyền mic, bấm Dừng và nghe lại bản ghi. Nếu trình duyệt không chép lời, gõ/sửa trực tiếp hoặc dùng đọc chính tả hệ điều hành. Khi bật AI, app thử Groq Whisper; nếu không phản hồi, ghi âm và bản chép vẫn được giữ để chuyển sang Tự đối chiếu hoặc copy lệnh.</p>
      </section>
    </div>
  );
}
