"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { NavMusicSetting } from "@/lib/decor";
import { playableTracks, skinNeedsProgress, type MusicTrack } from "@/lib/widgets/music";
import { useYouTubePlaylist } from "@/lib/widgets/use-youtube-player";
import type { MusicController } from "@/components/widgets/MusicPlayerWidget";

/** 네비게이션 뮤직의 디자인을 비워두면 쓰는 기본값(예전부터 심플한 재생 버튼). */
export const NAV_MUSIC_DEFAULT_SKIN = "simple" as const;

interface NavMusicContextValue extends MusicController {
  setting: NavMusicSetting | null;
  /** 재생할 수 있는 곡만 추린 목록. 비어 있으면 네비게이션에 음악 버튼이 안 보인다. */
  tracks: MusicTrack[];
  videoIds: string[];
}

const noop = () => {};
const NavMusicContext = createContext<NavMusicContextValue>({
  setting: null,
  tracks: [],
  videoIds: [],
  playing: false,
  index: 0,
  progress: { current: 0, duration: 0 },
  toggle: noop,
  playAt: noop,
  next: noop,
  prev: noop,
  seek: noop,
});

/**
 * 루트 레이아웃에 한 번만 놓여서 페이지를 옮겨 다녀도(홈→페어→글) 다시 만들어지지 않는다 —
 * 그래야 재생 중이던 곡이 페이지를 넘어가도 끊기지 않는다. 실제 유튜브 플레이어(숨겨진
 * iframe)도 여기서 한 번만 만든다. SiteHeader의 음악 버튼과 드롭다운 플레이어는 겉모습만 그리고,
 * 재생 상태·조작은 이 컨텍스트에서 가져다 쓴다(드롭다운을 닫았다 열어도 재생이 이어진다).
 */
export function NavMusicProvider({ children }: { children: React.ReactNode }) {
  const [setting, setSetting] = useState<NavMusicSetting | null>(null);

  useEffect(() => {
    fetch("/api/nav-music")
      .then((res) => res.json())
      .then((body) => setSetting(body.navMusic ?? null))
      .catch(() => setSetting(null));
  }, []);

  const { tracks, videoIds } = setting ? playableTracks(setting) : { tracks: [], videoIds: [] };
  const { containerRef, ...controller } = useYouTubePlaylist(videoIds, {
    trackProgress: skinNeedsProgress(setting?.skin ?? NAV_MUSIC_DEFAULT_SKIN),
  });

  return (
    <NavMusicContext.Provider value={{ setting, tracks, videoIds, ...controller }}>
      <div
        ref={containerRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      />
      {children}
    </NavMusicContext.Provider>
  );
}

export function useNavMusic() {
  return useContext(NavMusicContext);
}
