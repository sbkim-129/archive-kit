import { extractYouTubeId } from "./youtube";

export type MusicSkin = "lp" | "mp3" | "simple" | "card" | "cassette" | "cd" | "ipod";

export interface MusicTrack {
  id: string;
  url: string;
  /** 비우면 "1번째 곡"처럼 순서로 보여준다. */
  title?: string;
}

/** 뮤직 플레이어 위젯과 네비게이션 뮤직 플레이어가 함께 쓰는 곡 목록·디자인 설정. */
export interface MusicPlaylistSettings {
  /** 곡 목록. 예전에 만든 설정은 이게 없고 url/title 한 곡만 있다 — resolveTracks가 한 곡짜리 목록으로 바꿔 읽는다. */
  tracks?: MusicTrack[];
  url?: string;
  /** 예전 한 곡짜리 설정의 곡 제목. */
  title?: string;
  skin?: MusicSkin;
  /** 곡이 2개 이상일 때 곡 목록을 보여줄지. 비우면 보여준다. */
  showTrackList?: boolean;
  /** 곡 목록 위치 — 세로형은 플레이어 아래, 가로형은 플레이어 오른쪽. 비우면 세로형. */
  listLayout?: "vertical" | "horizontal";
}

const LEGACY_TRACK_ID = "legacy";

export function resolveTracks(settings: MusicPlaylistSettings): MusicTrack[] {
  if (settings.tracks) return settings.tracks;
  if (settings.url) return [{ id: LEGACY_TRACK_ID, url: settings.url, title: settings.title }];
  return [];
}

/** 유튜브 주소를 알아볼 수 있는 곡만 추려서, 곡과 영상 id를 같은 순서로 돌려준다. */
export function playableTracks(settings: MusicPlaylistSettings): { tracks: MusicTrack[]; videoIds: string[] } {
  const tracks: MusicTrack[] = [];
  const videoIds: string[] = [];
  for (const track of resolveTracks(settings)) {
    const id = extractYouTubeId(track.url);
    if (!id) continue;
    tracks.push(track);
    videoIds.push(id);
  }
  return { tracks, videoIds };
}

export function trackLabel(track: MusicTrack, i: number, total: number) {
  if (track.title) return track.title;
  return total > 1 ? `${i + 1}번째 곡` : "";
}

/** 진행바나 테이프 양처럼 재생 위치가 필요한 디자인. 이 디자인일 때만 재생 위치를 주기적으로 읽는다. */
export function skinNeedsProgress(skin: MusicSkin) {
  return skin === "card" || skin === "cassette" || skin === "ipod";
}
