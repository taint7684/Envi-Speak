"use client";

import { useEffect, useRef } from "react";

export type YouTubeErrorCode = 2 | 5 | 100 | 101 | 150 | string;

export interface YouTubePlayback {
  getCurrentTime(): number;
  getAvailablePlaybackRates(): number[];
  setPlaybackRate(rate: number): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  pauseVideo(): void;
  playVideo(): void;
  destroy(): void;
  loadVideoById(videoId: string): void;
}

type YouTubeAPI = {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    width: string;
    height: string;
    host?: string;
    playerVars: {
      playsinline: number;
      origin: string;
      rel: number;
      enablejsapi: number;
      cc_load_policy?: number;
      modestbranding?: number;
    };
    events: {
      onReady: (event: { target: YouTubePlayback }) => void;
      onError: (event: { data: YouTubeErrorCode }) => void;
      onStateChange?: (event: { data: number }) => void;
    };
  }) => YouTubePlayback;
};

export function YouTubePlayer({ videoId, onReady, onError, subtitles }: {
  videoId: string;
  onReady: (player: YouTubePlayback | null) => void;
  onError: (code: YouTubeErrorCode) => void;
  subtitles?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let player: YouTubePlayback | undefined;
    let timer: number | undefined;
    let disposed = false;
    let scriptReady = false;
    const deadline = window.setTimeout(() => { if (!disposed) onError("timeout"); }, 8000);

    const cleanup = () => {
      disposed = true;
      window.clearTimeout(deadline);
      window.clearTimeout(timer);
      try { player?.destroy(); } catch {}
      player = undefined;
      onReady(null);
    };

    const initPlayer = () => {
      if (disposed || !scriptReady) return;
      const api = (window as Window & { YT?: YouTubeAPI }).YT;
      if (!api?.Player) {
        timer = window.setTimeout(initPlayer, 100);
        return;
      }
      try {
        while (node.firstChild) node.removeChild(node.firstChild);
        const element = document.createElement("div");
        node.append(element);
        player = new api.Player(element, {
          videoId, width: "100%", height: "280", host: "https://www.youtube-nocookie.com",
          playerVars: {
            playsinline: 1, origin: window.location.origin, rel: 0, enablejsapi: 1,
            modestbranding: 1,
            ...(subtitles ? { cc_load_policy: 1 } : {}),
          },
          events: {
            onReady: ({ target }) => { if (!disposed) { window.clearTimeout(deadline); onReady(target); } },
            onError: ({ data }) => { if (!disposed) { window.clearTimeout(deadline); onError(data as YouTubeErrorCode); } },
          },
        });
      } catch { if (!disposed) onError("player-create"); }
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onload = () => { scriptReady = true; initPlayer(); };
      script.onerror = () => { if (!disposed) onError("script-load"); };
      document.head.append(script);
    } else {
      scriptReady = true;
      initPlayer();
    }

    return cleanup;
  }, [videoId, onReady, onError, subtitles]);
  return <div ref={host} />;
}
