import { env, pipeline, type AutomaticSpeechRecognitionPipeline, type ProgressInfo } from "@huggingface/transformers";

env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm!.numThreads = 1;

let recognizer: Promise<AutomaticSpeechRecognitionPipeline> | undefined;
function load(id: number) {
  recognizer ??= pipeline("automatic-speech-recognition", "Xenova/whisper-tiny.en", {
    dtype: "q8",
    device: "wasm",
    progress_callback: (progress: ProgressInfo) => {
      if (progress.status === "progress") self.postMessage({ id, progress: progress.progress });
    },
  }).catch((error: unknown) => { recognizer = undefined; throw error; });
  return recognizer;
}

self.onmessage = async ({ data }: MessageEvent<{ id: number; samples?: Float32Array }>) => {
  try {
    const transcribe = await load(data.id);
    const result = data.samples ? await transcribe(data.samples, {
      chunk_length_s: 25, stride_length_s: 4, return_timestamps: false,
    }) : null;
    self.postMessage({ id: data.id, text: result && !Array.isArray(result) ? result.text.trim() : "" });
  } catch {
    self.postMessage({ id: data.id, error: "Whisper trên máy chưa chạy được." });
  }
};
