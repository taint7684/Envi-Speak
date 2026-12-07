"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RmsVoiceDetector } from "@/lib/speech-metrics";
import { connectionLost } from "@/components/connection-gate";
import { getLocalDb } from "@/lib/db";

type AudioDraft = { blob: Blob; onset: number | null; duration: number; longest: number; pauses?: number; elapsed?: number };

export type SpeechError =
  | "permission"
  | "device"
  | "unsupported"
  | "interrupted"
  | "no-speech"
  | "cue"
  | null;

export type SpeechStatus =
  | "idle"
  | "requesting"
  | "listening"
  | "processing"
  | "recorded"
  | "error";

export function useSpeechMetrics(draftKey?: string) {
  const [speechSeconds, setSpeechSeconds] = useState(0);
  const [longestSpeechSeconds, setLongestSpeechSeconds] = useState(0);
  const [cueReady, setCueReady] = useState(false);
  const [longPause, setLongPause] = useState(false);
  const [pauseCount, setPauseCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [error, setError] = useState<SpeechError>(null);
  const [onsetLatencyMs, setOnsetLatencyMs] = useState<number | null>(null);
  const [heardSpeech, setHeardSpeech] = useState(false);
  const [speakingLevel, setSpeakingLevel] = useState(0);
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const deviceChangeRef = useRef<(() => void) | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const cueTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cueEndAtRef = useRef<number | null>(null);
  const detectorRef = useRef(new RmsVoiceDetector());
  const noiseSamplesRef = useRef<number[]>([]);
  const speakingDetectedRef = useRef(false);
  const lastLevelUpdateRef = useRef(0);
  const stoppingRef = useRef(false);
  const interruptedRef = useRef(false);
  const connectionPausedRef = useRef(false);
  const startedRef = useRef(false);
  const onsetRef = useRef<number | null>(null);

  const clearDraft = useCallback(async () => {
    if (draftKey) await getLocalDb().preferences.delete(["device", `audio-draft:${draftKey}`]).catch(() => {});
  }, [draftKey]);

  useEffect(() => {
    if (!draftKey) return;
    let active = true;
    void getLocalDb().preferences.get(["device", `audio-draft:${draftKey}`]).then((entry) => {
      if (!active || startedRef.current || !entry) return;
      const draft = entry.value as AudioDraft;
      if (!(draft.blob instanceof Blob) || !draft.blob.size) return;
      setRecordingBlob(draft.blob);
      setRecordingUrl(URL.createObjectURL(draft.blob));
      setOnsetLatencyMs(draft.onset);
      setSpeechSeconds(draft.duration);
      setLongestSpeechSeconds(draft.longest);
      setPauseCount(draft.pauses ?? 0);
      setElapsedSeconds(draft.elapsed ?? 0);
      setStatus("recorded");
    }).catch(() => {});
    return () => { active = false; };
  }, [draftKey]);

  const releaseMedia = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    streamRef.current = null;
    analyserRef.current = null;
    if (contextRef.current && contextRef.current.state !== "closed") {
      void contextRef.current.close();
    }
    contextRef.current = null;
    if (deviceChangeRef.current && navigator.mediaDevices?.removeEventListener) {
      navigator.mediaDevices.removeEventListener("devicechange", deviceChangeRef.current);
      deviceChangeRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    stoppingRef.current = true;
    setStatus("processing");
    if (cueTimerRef.current !== null) {
      window.clearTimeout(cueTimerRef.current);
      cueTimerRef.current = null;
    }
    window.speechSynthesis?.cancel();
    recorder.stop();
  }, []);

  const start = useCallback(
    async (cueText: string | null) => {
      if (!navigator.onLine || recorderRef.current?.state === "recording") return;
      if (cueText !== null && !cueText.trim()) throw new Error("An English cue is required.");

      setStatus("requesting");
      startedRef.current = true;
      connectionPausedRef.current = false;
      onsetRef.current = null;
      setError(null);
      setOnsetLatencyMs(null);
      setCueReady(false);
      setLongPause(false);
      setPauseCount(0);
      setElapsedSeconds(0);
      setHeardSpeech(false);
      setSpeakingLevel(0);
      setRecordingBlob(null);
      chunksRef.current = [];
      cueEndAtRef.current = null;
      detectorRef.current = new RmsVoiceDetector();
      noiseSamplesRef.current = [];
      speakingDetectedRef.current = false;
      stoppingRef.current = false;
      interruptedRef.current = false;

      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof window.MediaRecorder === "undefined" ||
        typeof window.AudioContext === "undefined"
      ) {
        setError("unsupported");
        setStatus("error");
        return;
      }

      const context = new AudioContext();
      contextRef.current = context;
      try {
        const resumeAudio = context.resume();
        let permissionTimedOut = false;
        const streamRequest = navigator.mediaDevices.getUserMedia({
          audio: {
            autoGainControl: true,
            echoCancellation: true,
            noiseSuppression: true,
            channelCount: 1,
          },
        });
        void streamRequest.then((lateStream) => {
          if (permissionTimedOut) lateStream.getTracks().forEach((track) => track.stop());
        }).catch(() => {});
        let permissionTimeoutId = 0;
        const permissionTimeout = new Promise<never>((_, reject) => {
          permissionTimeoutId = window.setTimeout(() => {
            permissionTimedOut = true;
            reject(new DOMException("Microphone permission timed out.", "NotAllowedError"));
          }, 12000);
        });
        const [stream] = await Promise.all([
          Promise.race([streamRequest, permissionTimeout]).then((resolvedStream) => {
            if (permissionTimedOut) {
              resolvedStream.getTracks().forEach((track) => track.stop());
              throw new DOMException("Microphone permission timed out.", "NotAllowedError");
            }
            return resolvedStream;
          }),
          resumeAudio,
        ]);
        window.clearTimeout(permissionTimeoutId);
        if (contextRef.current !== context || !navigator.onLine) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;

        const audioTrack = stream.getAudioTracks()[0];
        if (!audioTrack) {
          releaseMedia();
          setError("device");
          setStatus("error");
          return;
        }
        const handleDeviceChange = () => {
          if (recorderRef.current?.state === "recording" &&
            !streamRef.current?.getAudioTracks().some((track) => track.readyState === "live")) {
            interruptedRef.current = true;
            stop();
          }
        };
        deviceChangeRef.current = handleDeviceChange;
        navigator.mediaDevices?.addEventListener?.("devicechange", handleDeviceChange);

        const source = context.createMediaStreamSource(stream);
        const analyser = context.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.15;
        source.connect(analyser);
        analyserRef.current = analyser;

        const mimeType = [
          "audio/webm;codecs=opus",
          "audio/mp4",
          "audio/webm",
        ].find((candidate) => MediaRecorder.isTypeSupported(candidate));
        const recorder = new MediaRecorder(
          stream,
          { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 32000 },
        );
        recorderRef.current = recorder;
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunksRef.current.push(event.data);
        };
        recorder.onerror = () => {
          setError("interrupted");
          setStatus("error");
          releaseMedia();
        };
        let voicedMs = 0;
        let longestVoicedMs = 0;
        let segmentVoicedMs = 0;
        let lastVoiceAt = 0;
        let pauses = 0;
        let cueWasSpoken = false;
        let lastFrame = performance.now();
        let voicedThreshold = 0.018;
        recorder.onstop = () => {
          const elapsed = cueEndAtRef.current === null ? 0 : (performance.now() - cueEndAtRef.current) / 1000;
          setElapsedSeconds(elapsed);
          setSpeechSeconds(voicedMs / 1000);
          setLongestSpeechSeconds(longestVoicedMs / 1000);
          setPauseCount(pauses);
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          setRecordingBlob(blob);
          if (draftKey && connectionPausedRef.current && blob.size && speakingDetectedRef.current) {
            void getLocalDb().preferences.put({
              profileId: "device", key: `audio-draft:${draftKey}`,
              value: { blob, onset: onsetRef.current, duration: voicedMs / 1000, longest: longestVoicedMs / 1000, pauses, elapsed },
            }).catch(() => {});
          }
          if (recordingUrl) URL.revokeObjectURL(recordingUrl);
          setRecordingUrl(blob.size > 0 ? URL.createObjectURL(blob) : null);
          releaseMedia();

          if (interruptedRef.current) {
            setError("interrupted");
            setStatus("error");
          } else if (blob.size === 0 || !speakingDetectedRef.current) {
            setError("no-speech");
            setStatus("error");
          } else {
            setError(null);
            setStatus("recorded");
          }
          stoppingRef.current = false;
        };

        audioTrack.onended = () => {
          if (!stoppingRef.current && recorder.state === "recording") {
            interruptedRef.current = true;
            stop();
          }
        };

        const samples = new Uint8Array(analyser.fftSize);
        const measure = () => {
          analyser.getByteTimeDomainData(samples);
          let sumSquares = 0;
          for (const sample of samples) {
            const centered = (sample - 128) / 128;
            sumSquares += centered * centered;
          }
          const rms = Math.sqrt(sumSquares / samples.length);

          if (cueEndAtRef.current === null) {
            noiseSamplesRef.current.push(rms);
          } else if (!speakingDetectedRef.current) {
            const latency = detectorRef.current.observe(rms, performance.now());
            if (latency !== null) {
              speakingDetectedRef.current = true;
              if (cueWasSpoken || cueText === null) {
                onsetRef.current = latency;
                setOnsetLatencyMs(latency);
              }
              setHeardSpeech(true);
              if ("vibrate" in navigator) navigator.vibrate(12);
            }
          }

          const now = performance.now();
          if (cueEndAtRef.current !== null && rms >= voicedThreshold) {
            const frameMs = Math.min(50, now - lastFrame);
            if (lastVoiceAt && now - lastVoiceAt > 3000) {
              segmentVoicedMs = 0;
              pauses += 1;
            }
            segmentVoicedMs += frameMs;
            longestVoicedMs = Math.max(longestVoicedMs, segmentVoicedMs);
            lastVoiceAt = now;
            voicedMs += frameMs;
          }
          lastFrame = now;
          if (now - lastLevelUpdateRef.current >= 80) {
            setSpeakingLevel(Math.min(1, rms * 8));
            const startOfPause = lastVoiceAt || cueEndAtRef.current;
            setLongPause(startOfPause !== null && now - startOfPause >= 3000);
            lastLevelUpdateRef.current = now;
          }
          animationRef.current = requestAnimationFrame(measure);
        };

        recorder.start(250);
        setStatus("listening");
        animationRef.current = requestAnimationFrame(measure);

        if (cueText === null) {
          cueEndAtRef.current = performance.now();
          detectorRef.current.markCueEnd(cueEndAtRef.current);
          setCueReady(true);
          return;
        }

        cueTimerRef.current = window.setTimeout(() => {
          const noiseSamples = noiseSamplesRef.current;
          const averageNoise =
            noiseSamples.reduce((sum, sample) => sum + sample, 0) /
            Math.max(1, noiseSamples.length);
          voicedThreshold = Math.max(0.018, averageNoise * 3);
          detectorRef.current.setThreshold(voicedThreshold);

          const beginTurn = (hadAudio: boolean) => {
            if (recorder.state !== "recording") return;
            cueWasSpoken = hadAudio;
            cueEndAtRef.current = performance.now();
            detectorRef.current.markCueEnd(cueEndAtRef.current);
            setCueReady(true);
          };
          cueTimerRef.current = null;
          if (!window.speechSynthesis) { beginTurn(false); return; }
          const utterance = new SpeechSynthesisUtterance(cueText);
          utterance.lang = "en-US";
          utterance.onend = () => beginTurn(true);
          utterance.onerror = () => beginTurn(false);
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utterance);
        }, 350);
      } catch (caught) {
        releaseMedia();
        const name =
          caught && typeof caught === "object" && "name" in caught
            ? String(caught.name)
            : "";
        setError(
          name === "NotAllowedError" || name === "SecurityError"
            ? "permission"
            : name === "NotFoundError" || name === "DevicesNotFoundError"
              ? "device"
              : "interrupted",
        );
        setStatus("error");
      }
    },
    [draftKey, recordingUrl, releaseMedia, stop],
  );

  const reset = useCallback(() => {
    if (recorderRef.current?.state === "recording") stop();
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recorderRef.current = null;
    setStatus("idle");
    setError(null);
    setOnsetLatencyMs(null);
    setHeardSpeech(false);
    setSpeakingLevel(0);
    setRecordingBlob(null);
    setRecordingUrl(null);
  }, [recordingUrl, stop]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "hidden" &&
        recorderRef.current?.state === "recording"
      ) {
        interruptedRef.current = true;
        stop();
      }
    };
    const pauseForConnection = () => {
      if (recorderRef.current?.state === "recording") {
        connectionPausedRef.current = true;
        stop();
      }
      else if (contextRef.current && !recorderRef.current) {
        releaseMedia();
        setStatus("idle");
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener(connectionLost, pauseForConnection);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener(connectionLost, pauseForConnection);
      window.speechSynthesis?.cancel();
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      releaseMedia();
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
    };
  }, [recordingUrl, releaseMedia, stop]);

  return {
    status,
    speechSeconds,
    longestSpeechSeconds,
    cueReady,
    longPause,
    pauseCount,
    elapsedSeconds,
    error,
    onsetLatencyMs,
    heardSpeech,
    speakingLevel,
    recordingBlob,
    recordingUrl,
    start,
    stop,
    reset,
    clearDraft,
  };
}
