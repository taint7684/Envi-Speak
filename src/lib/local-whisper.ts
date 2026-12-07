type WorkerReply = { id: number; progress?: number; text?: string; error?: string };

let worker: Worker | undefined;
let counter = 0;

export function runLocalWhisper(signal: AbortSignal, samples?: Float32Array, progress?: (percent: number) => void) {
  signal.throwIfAborted();
  const runtime = worker ??= new Worker(new URL("./whisper.worker.ts", import.meta.url), { type: "module" });
  const id = ++counter;
  return new Promise<string>((resolve, reject) => {
    const cleanup = () => {
      signal.removeEventListener("abort", cancel);
      runtime.removeEventListener("message", receive);
      runtime.removeEventListener("error", unavailable);
    };
    const cancel = () => { cleanup(); reject(signal.reason); };
    const unavailable = () => {
      cleanup();
      runtime.terminate();
      if (worker === runtime) worker = undefined;
      reject(new Error("Whisper trên máy chưa chạy được."));
    };
    const receive = ({ data }: MessageEvent<WorkerReply>) => {
      if (data.id !== id) return;
      if (typeof data.progress === "number") { progress?.(data.progress); return; }
      cleanup();
      if (data.error) reject(new Error(data.error));
      else resolve(data.text ?? "");
    };
    signal.addEventListener("abort", cancel, { once: true });
    runtime.addEventListener("message", receive);
    runtime.addEventListener("error", unavailable);
    // Keep the original samples for cloud fallback.
    runtime.postMessage({ id, samples });
  });
}
