export const SAMPLE_RATE = 16000;
export const CLOUD_CHUNK_SECONDS = 40;

export async function decodeSpeech(blob: Blob) {
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const input = await decoder.decodeAudioData(await blob.arrayBuffer());
  const samples = new Float32Array(input.length);
  for (let channel = 0; channel < input.numberOfChannels; channel++) {
    const source = input.getChannelData(channel);
    for (let i = 0; i < source.length; i++) samples[i] += source[i] / input.numberOfChannels;
  }
  return samples;
}

export function waveBlob(samples: Float32Array, sampleRate = SAMPLE_RATE) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  function tag(at: number, value: string) {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i));
  }
  tag(0, "RIFF"); view.setUint32(4, buffer.byteLength - 8, true);
  tag(8, "WAVE"); tag(12, "fmt "); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  tag(36, "data"); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + i * 2, Math.round(32767 * Math.min(1, Math.max(-1, samples[i]))), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function cloudAudioSeconds(buffer: ArrayBuffer) {
  if (buffer.byteLength < 46) return null;
  const view = new DataView(buffer);
  const tag = (at: number) => view.getUint32(at).toString(16);
  if (tag(0) !== "52494646" || tag(8) !== "57415645" || tag(12) !== "666d7420" ||
    tag(36) !== "64617461" || view.getUint32(16, true) !== 16 || view.getUint16(20, true) !== 1 ||
    view.getUint16(22, true) !== 1 || view.getUint32(24, true) !== SAMPLE_RATE ||
    view.getUint32(28, true) !== SAMPLE_RATE * 2 || view.getUint16(32, true) !== 2 ||
    view.getUint16(34, true) !== 16 || view.getUint32(4, true) !== buffer.byteLength - 8 ||
    view.getUint32(40, true) !== buffer.byteLength - 44 || buffer.byteLength % 2) return null;
  return (buffer.byteLength - 44) / (SAMPLE_RATE * 2);
}
