"use client";

import { extractYouTubeId } from "@/lib/widgets/youtube";
import { resolveTracks, type MusicPlaylistSettings, type MusicSkin, type MusicTrack } from "@/lib/widgets/music";
import { Button, CheckField, Field, Hint, Segmented, Select, TextInput } from "@/components/tool";

const SKIN_OPTIONS: { id: MusicSkin; label: string }[] = [
  { id: "lp", label: "LP 플레이어" },
  { id: "mp3", label: "mp3 플레이어" },
  { id: "simple", label: "심플한 재생 버튼" },
  { id: "card", label: "앨범 카드" },
  { id: "cassette", label: "카세트 테이프" },
  { id: "cd", label: "CD 플레이어" },
  { id: "ipod", label: "아이팟 클래식" },
];

const LIST_LAYOUT_OPTIONS: { id: NonNullable<MusicPlaylistSettings["listLayout"]>; label: string }[] = [
  { id: "vertical", label: "세로형 (아래에 목록)" },
  { id: "horizontal", label: "가로형 (옆에 목록)" },
];

/**
 * 곡 목록(추가·순서·삭제) + 곡 목록 보이기·위치 + 디자인. 위젯 설정 폼과 사이트 설정(네비게이션 뮤직)이 같이 쓴다.
 * placeLabel은 "위젯에 곡 목록 보이기"처럼 목록이 어디에 보이는지 적는 말.
 * (방문자 화면 파일 MusicPlayerWidget.tsx에 있던 것을 편집용 코드라 여기로 옮겼다 — 리팩토링 R5-나)
 */
export function MusicPlaylistFields({
  value,
  onChange,
  defaultSkin = "lp",
  placeLabel = "위젯",
}: {
  value: MusicPlaylistSettings;
  onChange: (patch: Partial<MusicPlaylistSettings>) => void;
  defaultSkin?: MusicSkin;
  placeLabel?: string;
}) {
  const tracks = resolveTracks(value);

  // 곡 목록을 한 번이라도 고치면 tracks로만 저장하고, 예전 한 곡짜리 url/title은 비운다.
  function setTracks(next: MusicTrack[]) {
    onChange({ tracks: next, url: "", title: undefined });
  }
  function updateTrack(id: string, patch: Partial<MusicTrack>) {
    setTracks(tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }
  function moveTrack(i: number, direction: -1 | 1) {
    const j = i + direction;
    if (j < 0 || j >= tracks.length) return;
    const next = [...tracks];
    [next[i], next[j]] = [next[j], next[i]];
    setTracks(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm text-[var(--tool-ink-muted)]">곡 목록</span>
      {tracks.map((track, i) => {
        const invalid = track.url.trim() !== "" && !extractYouTubeId(track.url);
        return (
          <div key={track.id} className="flex flex-col gap-1.5 rounded-lg border border-[var(--tool-hairline)] p-2.5">
            <div className="flex items-center gap-1.5">
              <span className="w-5 shrink-0 text-center font-mono text-xs text-[var(--tool-ink-subtle)]">{i + 1}</span>
              <TextInput
                value={track.title ?? ""}
                onChange={(e) => updateTrack(track.id, { title: e.target.value })}
                placeholder="곡 제목(선택)"
                className="min-w-0 flex-grow"
              />
              <div className="flex shrink-0 flex-col">
                <button
                  type="button"
                  title="위로"
                  disabled={i === 0}
                  onClick={() => moveTrack(i, -1)}
                  className="h-4 w-5 text-[10px] leading-none text-[var(--tool-ink-subtle)] disabled:opacity-30"
                >
                  ▲
                </button>
                <button
                  type="button"
                  title="아래로"
                  disabled={i === tracks.length - 1}
                  onClick={() => moveTrack(i, 1)}
                  className="h-4 w-5 text-[10px] leading-none text-[var(--tool-ink-subtle)] disabled:opacity-30"
                >
                  ▼
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <TextInput
                value={track.url}
                onChange={(e) => updateTrack(track.id, { url: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="min-w-0 flex-grow"
              />
              <Button
                variant="danger"
                size="xs"
                className="px-1"
                onClick={() => setTracks(tracks.filter((t) => t.id !== track.id))}
              >
                삭제
              </Button>
            </div>
            {invalid && <p className="text-xs text-red-400">유튜브 주소를 알아볼 수 없어요.</p>}
          </div>
        );
      })}
      <Button size="md" onClick={() => setTracks([...tracks, { id: crypto.randomUUID(), url: "" }])}>
        + 곡 추가
      </Button>
      {tracks.length > 1 && (
        <CheckField
          label={`${placeLabel}에 곡 목록 보이기`}
          checked={value.showTrackList !== false}
          onChange={(e) => onChange({ showTrackList: e.target.checked })}
        />
      )}
      {tracks.length > 1 && value.showTrackList !== false && (
        <Field as="div" label="곡 목록 위치">
          <Segmented
            options={LIST_LAYOUT_OPTIONS}
            value={value.listLayout ?? "vertical"}
            onChange={(listLayout) => onChange({ listLayout })}
          />
        </Field>
      )}
      <Field label="디자인">
        <Select value={value.skin ?? defaultSkin} onChange={(e) => onChange({ skin: e.target.value as MusicSkin })}>
          {SKIN_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </Select>
      </Field>
      <Hint>
        방문자가 재생 버튼을 눌러야 재생돼요(자동재생 없음). 곡이 끝나면 다음 곡으로 넘어가고, 마지막 곡 다음엔 처음으로 돌아가요.
      </Hint>
    </div>
  );
}
