import { transcribeWithAi } from "./ai-client";
import { decodeSpeech } from "./cloud-audio";
import { runLocalWhisper } from "./local-whisper";
import { transcribeLocally } from "./local-transcription";

const modelFlag = "envi-whisper-tiny-en";
export type SpeechEngine = "Whisper trên máy" | "Groq" | "Trình duyệt" | "Nhập tay";

export function localModelEnabled() {
  try { return localStorage.getItem(modelFlag) === "ready"; } catch { return false; }
}

export async function downloadSpeechModel(signal: AbortSignal, progress: (percent: number) => void) {
  await runLocalWhisper(signal, undefined, progress);
  localStorage.setItem(modelFlag, "ready");
}

export async function transcribeTurn({ blob, live, ai, signal, report }: {
  blob: Blob; live: string; ai: boolean; signal: AbortSignal; report: (engine: SpeechEngine, message: string) => void;
}) {
  const failures: string[] = [];
  let samples: Float32Array | undefined;
  async function attempt(engine: SpeechEngine, message: string, job: () => Promise<string>) {
    signal.throwIfAborted();
    report(engine, message);
    try {
      const result = await job();
      signal.throwIfAborted();
      if (result.trim()) return { engine, text: result.trim() };
      failures.push(`${engine} chưa nhận được lời nói.`);
    } catch (error) {
      signal.throwIfAborted();
      failures.push(error instanceof Error ? error.message : `${engine} chưa sẵn sàng.`);
    }
    return null;
  }
  // Tự tải model ở lần dùng đầu (nếu mạng cho phép) để khách và Brave/iPhone vẫn có bản chép tự động.
  const local = await attempt("Whisper trên máy", localModelEnabled() ? "Đang chép lời trên máy…" : "Đang tải mô hình giọng nói lần đầu rồi chép lời…", async () => {
    samples = await decodeSpeech(blob);
    const text = await runLocalWhisper(AbortSignal.any([signal, AbortSignal.timeout(localModelEnabled() ? 90_000 : 240_000)]), samples);
    try { localStorage.setItem(modelFlag, "ready"); } catch { /* ignore */ }
    return text;
  });
  if (local) return local;
  if (ai) {
    const cloud = await attempt("Groq", "Đang chép lời bằng Groq Whisper…", () =>
      transcribeWithAi(blob, AbortSignal.any([signal, AbortSignal.timeout(35_000)]), samples));
    if (cloud) return cloud;
  }
  const browser = await attempt("Trình duyệt", "Đang kiểm tra bản chép từ trình duyệt…", () =>
    live.trim() ? Promise.resolve(live) : transcribeLocally(blob, AbortSignal.any([signal, AbortSignal.timeout(8000)])));
  if (browser) return browser;
  report("Nhập tay", `${failures[ai && failures.length > 1 ? 1 : 0]} Bản ghi vẫn còn. Bạn có thể gõ hoặc dán lời mình nói.`);
  return { engine: "Nhập tay" as const, text: "" };
}
