import { SpeechSession } from "@/components/speech-session";
import { mockSentences } from "@/lib/content";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return mockSentences.map((sentence) => ({
    sentenceId: sentence.id,
  }));
}

export default async function SpeakPage({
  params,
}: {
  params: Promise<{ sentenceId: string }>;
}) {
  const { sentenceId } = await params;
  const sentence = mockSentences.find((item) => item.id === sentenceId);
  if (!sentence) notFound();

  return <SpeechSession sentence={sentence} />;
}
