import Link from "next/link";

const guides = [
  ["Hôm nay", "/", [
    "Mở Hôm nay để xem việc nên làm trong buổi này. Nếu app hỏi, chọn thời gian học, chủ đề quan tâm và vai trò IT hoặc BA.",
    "Mở bài được đề xuất hoặc vào Luyện để tự chọn. Có thể bắt đầu bằng vài thẻ đến hạn rồi dành phần lớn thời gian để nói.",
  ]],
  ["AI Speaking", "/ai-speaking", [
    "Mở Đổi bài để chọn chủ đề, câu hỏi, mức A2/B1/B2 và chế độ. Đọc hoặc nghe câu hỏi. Hãy thử nói một lượt trước khi mở Gợi ý & câu mẫu.",
    "Bấm mic, cho phép quyền và nói thành câu. Bấm Dừng ghi rồi nghe lại. Nếu bản chép thiếu chữ, sửa trực tiếp theo đúng lời mình đã nói.",
    "Ở Luyện với AI, tích Tôi đã soát bản chép rồi bấm Nhận góp ý. Đọc góp ý, nghe bản sửa nếu có, và thử nói lại một lượt. Ở Luyện thường, bấm Tự đối chiếu.",
    "Bấm Câu tiếp theo để làm hết năm câu. Mở Ghi chú và công cụ nếu muốn lưu cụm để ôn hoặc sao chép bản chép.",
  ]],
  ["Talk Picture", "/picture-talk", [
    "Chọn ảnh và mức gợi ý. Bắt đầu bằng Tả, rồi thử Kể, Ý kiến hoặc Giải thích với cùng ảnh.",
    "Nhìn ảnh, đọc câu hỏi và bật mic. Bắt đầu bằng một chi tiết quan sát được, sau đó mở rộng bằng lý do hoặc ví dụ.",
    "Mở bài mẫu sau khi nói. Với 4/3/2, kể lại cùng nội dung trong ba lượt ngắn dần để tập bỏ từ thừa.",
  ]],
  ["Free Talk AI", "/conversation", [
    "Chọn Free Talk để trò chuyện, Coach để luyện có góp ý, hoặc Mission để nhập vai với mục tiêu và biến cố.",
    "Bật mic và trả lời bằng 2–4 câu. Dùng một cụm giữ nhịp khi cần thêm thời gian. Trong Luyện thường, chọn nhánh để tiếp tục hội thoại.",
    "Bấm Kết thúc hội thoại khi xong. Nếu đang luyện cho mốc tương tác B2, dùng mục ghi buổi tương tác để lưu bằng chứng.",
  ]],
  ["Shadowing", "/shadowing", [
    "Chọn bài audio hoặc dán link YouTube và bấm Mở video. Nếu video chưa tải được, chọn bài audio mẫu đang có.",
    "Nghe một lượt để bắt nhịp. Thử giảm tốc hoặc đặt A và B để lặp một đoạn ngắn.",
    "Nhại đồng thời với mẫu, rồi nhại trễ sau khi nghe. Ở Kể lại, nhìn ít gợi ý hơn và kể bằng lời của bạn.",
  ]],
  ["Phát âm", "/pronunciation", [
    "Chọn bài và nghe từng từ trong cặp. Chú ý điểm khác nhau như âm cuối hoặc trọng âm.",
    "Bật mic và đọc nguyên câu. Nghe bản ghi để đối chiếu với mẫu, rồi nói lại hoặc chuyển bài.",
    "Khi kiểm tra độ dễ hiểu, nhờ người nghe xác nhận họ đã bắt đúng ý chính ngay lần đầu.",
  ]],
  ["Cụm từ phản xạ", "/flashcards", [
    "Chọn Đến hạn + 10 câu mới cho lượt học hằng ngày. Dùng Danh sách để tìm câu và Trắc nghiệm để kiểm tra nhanh.",
    "Ở mặt tiếng Việt, nói câu tiếng Anh trước khi bấm Xem kết quả. Nghe mẫu nếu cần rồi tự đánh dấu mức nhớ.",
    "Hôm sau quay lại lượt đến hạn hoặc chọn Ôn thẻ chưa biết. Lịch ôn dựa trên từng thẻ, nên bạn có thể tiếp tục từ tiến độ đã lưu.",
  ]],
  ["Từ vựng", "/vocabulary", [
    "Vào Danh sách để tìm từ theo chủ đề. Mặt trước thẻ có từ tiếng Anh, phiên âm và nút nghe. Lật thẻ để xem nghĩa, từ loại và ví dụ có sẵn.",
    "Chọn Đã biết hoặc Chưa biết. Dùng danh sách chưa biết để gom từ từ bài học và chọn Ôn thẻ chưa biết hoặc Trắc nghiệm để ôn.",
  ]],
  ["Ngữ pháp nói", "/spoken-grammar", [
    "Chọn Xây câu từng lớp, 6 thì để nói hoặc Ngữ pháp B2. Đọc công thức, cách dùng và mini hội thoại trước khi làm bài.",
    "Làm từng câu, đọc lời giải và nói to câu hoàn chỉnh. Sau một chủ điểm, thử bộ tổng hợp hoặc sang tab Kiểm tra để trộn các chủ điểm.",
    "Dùng prompt Nói về chính bạn để nói 30–45 giây. Gặp từ chưa biết, dùng công cụ lưu từ để ôn trong Từ vựng.",
  ]],
  ["Reading", "/reading", [
    "Chọn bài theo trình độ, đọc tìm ý chính và nghe mẫu nếu cần. Lưu từ chưa biết từ bài đọc để ôn sau.",
    "Trả lời các câu hỏi rồi thu âm phần tóm tắt ba ý bằng lời của bạn. Sau đó ôn lại hai cụm được chuyển sang Reflex.",
  ]],
  ["Tiến bộ", "/progress", [
    "Xem thời gian nói, các buổi gần đây và số mục B2 đã xác nhận. Các số có nhãn ước tính dùng để theo dõi xu hướng luyện.",
    "Mở Mirror, Real-World và đánh giá để so sánh bản ghi và mở từng mục B2. Lưu bằng chứng từ bài nói hoặc cuộc trò chuyện thực tế.",
  ]],
  ["Sổ tay", "/notebook", [
    "Chọn Từ vựng hoặc Điểm cần luyện để xem mục đã lưu. Dùng Cần ôn để đánh dấu điểm muốn quay lại và Đã thuộc khi đã dùng được.",
    "Bấm Luyện lại nhanh, nói câu chứa cụm đã lưu, rồi lưu lượt nói nếu muốn nghe lại.",
  ]],
  ["Cài đặt", "/settings", [
    "Đăng nhập Google để sử dụng cùng hồ sơ học trên các thiết bị. Chọn Đồng bộ ngay để kiểm tra trạng thái.",
    "Bản ghi âm vẫn ở trình duyệt đã ghi. Khi mạng trở lại, app tự thử đồng bộ các thay đổi đã lưu lên tài khoản.",
  ]],
  ["Tham khảo cách học", "/study-plan", [
    "Mở khi cần chọn bài theo thời gian rảnh hoặc muốn sắp xếp buổi luyện. Ưu tiên dành phần lớn buổi cho lời nói của chính bạn.",
  ]],
] as const;

export default function GuidePage() {
  return (
    <div className="page-stack guide-workspace">
      <header>
        <h1>Hướng dẫn sử dụng</h1>
        <p className="lede">Chọn một chức năng để xem các bước luyện và mở bài.</p>
      </header>
      <section className="sentence-card guide-review">
        <h2>Khi mạng yếu hoặc mic chưa chép lời</h2>
        <p>Giữ tab đang học mở. Bạn vẫn có thể ghi âm, sửa bản chép và làm bài đã tải. Nếu AI chưa phản hồi, chọn Luyện thường hoặc nhập bản chép bằng tay, rồi thử AI lại khi mạng ổn.</p>
        <p>Video YouTube, đăng nhập và tải bài lần đầu cần kết nối. Audio đã tải và giọng đọc có sẵn trên thiết bị có thể dùng tùy trình duyệt. Tránh tải lại trang giữa lượt nói.</p>
      </section>
      <section className="guide-grid" aria-label="Hướng dẫn từng chức năng">
        {guides.map(([title, href, steps]) => (
          <details className="sentence-card guide-card" key={href}>
            <summary>{title}</summary>
            <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
            <Link className="button button-primary" href={href}>Mở {title}</Link>
          </details>
        ))}
      </section>
    </div>
  );
}
