"use client";

import { useEffect, useRef } from "react";

export interface YouTubePlayback {
  getCurrentTime(): number;
  getAvailablePlaybackRates(): number[];
  setPlaybackRate(rate: number): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  pauseVideo(): void;
  destroy(): void;
}

type YouTubeAPI = {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    width: string;
    height: string;
    playerVars: { playsinline: number; origin: string };
    events: { onReady: (event: { target: YouTubePlayback }) => void; onError: () => void };
  }) => YouTubePlayback;
};

export function YouTubePlayer({ videoId, onReady, onError }: {
  videoId: string;
  onReady: (player: YouTubePlayback | null) => void;
  onError: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let player: YouTubePlayback | undefined;
    let timer: number | undefined;
    let disposed = false;
    const deadline = window.setTimeout(onError, 6000);
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.append(script);
    }
    const initialize = () => {
      if (disposed) return;
      const api = (window as Window & { YT?: YouTubeAPI }).YT;
      if (!api?.Player) {
        timer = window.setTimeout(initialize, 100);
        return;
      }
      const element = document.createElement("div");
      node.append(element);
      player = new api.Player(element, {
        videoId, width: "100%", height: "250",
        playerVars: { playsinline: 1, origin: window.location.origin },
        events: {
          onReady: ({ target }) => { if (!disposed) { window.clearTimeout(deadline); onReady(target); } },
          onError: () => { if (!disposed) onError(); },
        },
      });
    };
    initialize();
    return () => {
      disposed = true;
      window.clearTimeout(deadline);
      window.clearTimeout(timer);
      player?.destroy();
      onReady(null);
    };
  }, [videoId, onReady, onError]);
  return <div ref={host} />;
}
