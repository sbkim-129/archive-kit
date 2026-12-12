"use client";

import { useEffect, useRef, useState } from "react";

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

interface YTPlayerEvent {
  data: number;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement,
        opts: {
          videoId: string;
          playerVars?: Record<string, number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (e: YTPlayerEvent) => void;
          };
        },
      ) => YTPlayer;
      PlayerState: { PLAYING: number; ENDED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (apiLoadPromise) return apiLoadPromise;
  apiLoadPromise = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    if (document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) return;
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  });
  return apiLoadPromise;
}

/**
 * 뮤직 플레이어용 — 유튜브 iframe API로 여러 곡을 순서대로 튼다(자동재생 없음, 방문자가
 * 직접 눌러야 재생됨). 실제 유튜브 화면은 안 보이게 숨기고, 위젯은 자기만의 꾸민 모습을
 * 그 위에 보여준다. 곡이 끝나면 다음 곡으로 넘어가고 마지막 곡 다음엔 처음으로 돌아간다
 * (한 곡뿐이면 끝나면 멈춘다).
 */
export function useYouTubePlaylist(videoIds: string[], options?: { trackProgress?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const indexRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  /** 초 단위. trackProgress를 켠 경우에만 재생 중 0.5초마다 갱신한다(진행바용). */
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const trackProgress = options?.trackProgress ?? false;

  const idsKey = videoIds.join(",");
  const [prevIdsKey, setPrevIdsKey] = useState(idsKey);
  if (prevIdsKey !== idsKey) {
    setPrevIdsKey(idsKey);
    setIndex(0);
    setProgress({ current: 0, duration: 0 });
  }

  useEffect(() => {
    const ids = idsKey ? idsKey.split(",") : [];
    const host = containerRef.current;
    if (ids.length === 0 || !host) return;
    let cancelled = false;
    indexRef.current = 0;
    // 유튜브 API는 넘겨준 요소를 자기 iframe으로 "갈아 끼운다". React가 그린 요소를 넘기면 나중에 React가
    // 그걸 지우려다 "removeChild … not a child" 오류로 화면이 깨진다. 그래서 React는 바깥 상자(host)만
    // 알고, 유튜브에는 여기서 직접 만든 안쪽 상자를 넘긴다.
    const mount = document.createElement("div");
    host.appendChild(mount);

    loadYouTubeApi().then(() => {
      const YT = window.YT;
      if (cancelled || !YT) return;
      playerRef.current = new YT.Player(mount, {
        videoId: ids[0],
        playerVars: { controls: 0, disablekb: 1, modestbranding: 1, rel: 0 },
        events: {
          onReady: () => {
            readyRef.current = true;
            // 준비되기 전에 다른 곡을 골랐으면 그 곡으로 맞춰둔다(재생은 안 함).
            if (indexRef.current !== 0) playerRef.current?.cueVideoById(ids[indexRef.current]);
          },
          onStateChange: (e) => {
            setPlaying(e.data === YT.PlayerState.PLAYING);
            if (e.data === YT.PlayerState.ENDED && ids.length > 1) {
              const next = (indexRef.current + 1) % ids.length;
              indexRef.current = next;
              setIndex(next);
              setProgress({ current: 0, duration: 0 });
              playerRef.current?.loadVideoById(ids[next]);
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      readyRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // 이미 사라진 플레이어 — 아래에서 상자째 비운다.
      }
      playerRef.current = null;
      host.replaceChildren();
      setPlaying(false);
    };
  }, [idsKey]);

  useEffect(() => {
    if (!trackProgress || !playing) return;
    const timer = setInterval(() => {
      const player = playerRef.current;
      if (!player || !readyRef.current) return;
      setProgress({ current: player.getCurrentTime(), duration: player.getDuration() });
    }, 500);
    return () => clearInterval(timer);
  }, [trackProgress, playing]);

  function toggle() {
    if (!playerRef.current || !readyRef.current) return;
    if (playing) playerRef.current.pauseVideo();
    else playerRef.current.playVideo();
  }

  /** i번째 곡으로 옮겨서 바로 튼다. 범위를 넘으면 처음/끝으로 돌아간다. */
  function playAt(i: number) {
    const ids = idsKey ? idsKey.split(",") : [];
    if (ids.length === 0) return;
    const n = ((i % ids.length) + ids.length) % ids.length;
    indexRef.current = n;
    setIndex(n);
    setProgress({ current: 0, duration: 0 });
    if (readyRef.current) playerRef.current?.loadVideoById(ids[n]);
  }

  /** 곡 길이 대비 0~1 위치로 옮긴다(진행바 클릭). 길이를 아직 모르면 아무것도 안 한다. */
  function seek(fraction: number) {
    const player = playerRef.current;
    if (!player || !readyRef.current || progress.duration <= 0) return;
    const seconds = Math.max(0, Math.min(1, fraction)) * progress.duration;
    player.seekTo(seconds, true);
    setProgress({ current: seconds, duration: progress.duration });
  }

  return {
    containerRef,
    playing,
    index,
    progress,
    toggle,
    playAt,
    seek,
    next: () => playAt(index + 1),
    prev: () => playAt(index - 1),
  };
}

/** 한 곡짜리(네비게이션 뮤직 버튼 등). */
export function useYouTubePlayer(videoId: string | null) {
  const { containerRef, playing, toggle } = useYouTubePlaylist(videoId ? [videoId] : []);
  return { containerRef, playing, toggle };
}
