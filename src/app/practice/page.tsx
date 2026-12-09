import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function PracticePage() {
  const modes = [
    { title: "Ngữ pháp nói", desc: "Xây câu và luyện nói theo từng điểm ngữ pháp.", href: "/spoken-grammar" },
    { title: "Reading", desc: "Đoạn đọc, câu hỏi và tóm tắt bằng lời của bạn.", href: "/reading" },
    { title: "Shadowing & Retell", desc: "Nhại đồng thời video và kể lại đoạn phim.", href: "/shadowing" },
    { title: "Picture Talk", desc: "Nêu ý kiến về ảnh theo 4 cấp độ khó.", href: "/picture-talk" },
    { title: "Voice Diary & Sentence Builder", desc: "Luyện nói ngắn hàng ngày.", href: "/drill" },
    { title: "Luyện thường", desc: "Cứ nói theo cách của bạn, bắt đầu từ câu đơn.", href: "/flashcards" },
    { title: "Hội thoại AI", desc: "Free Talk, Coach và Mission với AI phản hồi.", href: "/conversation" },
  ];

  return (
    <div className="page-stack practice-page">
      <section className="welcome-row">
        <h1>Luyện nói</h1>
        <p className="lede">Chọn một dạng bài để bắt đầu. Mỗi bài là một việc chính, không phải cuộn nhiều để bắt đầu nói.</p>
      </section>
      <section className="mode-grid">
        {modes.map((mode) => (
          <article key={mode.href} className="mode-card practice-mode-card">
            <Card className="practice-mode-card-inner">
              <CardHeader>
                <CardTitle>{mode.title}</CardTitle>
                <CardDescription>{mode.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link className="button button-primary" href={mode.href}>
                  Bắt đầu
                </Link>
              </CardContent>
            </Card>
          </article>
        ))}
      </section>
    </div>
  );
}
