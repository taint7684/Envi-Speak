import { Suspense } from "react";
import { LocalSpeechSession } from "@/components/local-speech-session";

export default function SpeakPage() {
  return <Suspense fallback={<p>Đang mở bài học…</p>}><LocalSpeechSession /></Suspense>;
}
