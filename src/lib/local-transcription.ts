type LocalRecognition = {
  lang: string;
  processLocally: boolean;
  continuous: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: (track: MediaStreamTrack) => void;
  stop: () => void;
  abort: () => void;
};

export async function transcribeLocally(blob: Blob, signal: AbortSignal) {
  const Recognition = (window as Window & {
    SpeechRecognition?: (new () => LocalRecognition) & {
      available?: (options: { langs: string[]; processLocally: boolean }) => Promise<string>;
    };
  }).SpeechRecognition;
  if (!Recognition?.available || await Recognition.available({ langs: ["en-US"], processLocally: true }) !== "available") return "";
  signal.throwIfAborted();
  const recognition = new Recognition();
  recognition.lang = "en-US";
  recognition.processLocally = true;
  recognition.continuous = true;
  const context = new AudioContext();
  const destination = context.createMediaStreamDestination();
  try {
    const source = context.createBufferSource();
    source.buffer = await context.decodeAudioData(await blob.arrayBuffer());
    source.connect(destination);
    await context.resume();
    signal.throwIfAborted();
    return await new Promise<string>((resolve) => {
      const parts: string[] = [];
      const cancel = () => {
        recognition.abort();
        finish("");
      };
      const finish = (text: string) => {
        signal.removeEventListener("abort", cancel);
        resolve(text);
      };
      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) parts[i] = event.results[i][0].transcript;
      };
      recognition.onend = () => finish(parts.join(" ").trim());
      recognition.onerror = () => finish("");
      source.onended = () => recognition.stop();
      signal.addEventListener("abort", cancel, { once: true });
      try {
        recognition.start(destination.stream.getAudioTracks()[0]);
        source.start();
      } catch { cancel(); }
    });
  } finally {
    destination.stream.getTracks().forEach((track) => track.stop());
    await context.close();
  }
}
