"use client";

import { useEffect, useRef, useState } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { youTubeThumbnailUrl } from "@/lib/widgets/youtube";
import { useYouTubePlaylist } from "@/lib/widgets/use-youtube-player";
import { playableTracks, skinNeedsProgress, trackLabel, type MusicPlaylistSettings, type MusicSkin, type MusicTrack } from "@/lib/widgets/music";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";

export type { MusicTrack };

export interface MusicPlayerConfig extends WidgetChromeConfig, MusicPlaylistSettings {
  url: string;
}

function PlayButton({ playing, onClick, size = 44 }: { playing: boolean; onClick: () => void; size?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? "정지" : "재생"}
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, backgroundColor: "var(--pa-accent-filled)", color: "var(--pa-button-ink, #fff)" }}
    >
      {playing ? (
        <svg width={size * 0.34} height={size * 0.34} viewBox="0 0 24 24" fill="currentColor">
          <rect x="5" y="4" width="5" height="16" />
          <rect x="14" y="4" width="5" height="16" />
        </svg>
      ) : (
        <svg width={size * 0.34} height={size * 0.34} viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 4l14 8-14 8V4z" />
        </svg>
      )}
    </button>
  );
}

function SkipButton({ direction, onClick }: { direction: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === "prev" ? "이전 곡" : "다음 곡"}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
      style={{ color: "var(--pa-ink-muted)" }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={direction === "prev" ? { transform: "scaleX(-1)" } : undefined}>
        <path d="M5 4l11 8-11 8V4z" />
        <rect x="17" y="4" width="3" height="16" />
      </svg>
    </button>
  );
}

/** 재생 버튼과, 곡이 여러 개면 양옆에 이전/다음 버튼. */
function Transport({
  playing,
  multi,
  size,
  onToggle,
  onPrev,
  onNext,
}: {
  playing: boolean;
  multi: boolean;
  size: number;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {multi && <SkipButton direction="prev" onClick={onPrev} />}
      <PlayButton playing={playing} onClick={onToggle} size={size} />
      {multi && <SkipButton direction="next" onClick={onNext} />}
    </div>
  );
}

function TrackList({
  tracks,
  current,
  playing,
  onSelect,
  divider,
}: {
  tracks: MusicTrack[];
  current: number;
  playing: boolean;
  onSelect: (i: number) => void;
  /** 세로형(플레이어 아래)일 때 위쪽 구분선. 가로형은 감싸는 쪽이 왼쪽 구분선을 긋는다. */
  divider: boolean;
}) {
  return (
    <ol
      className={`no-scrollbar min-h-0 w-full flex-1 overflow-auto ${divider ? "border-t pt-1.5" : ""}`}
      style={{ borderColor: "var(--pa-line)" }}
    >
      {tracks.map((track, i) => {
        const active = i === current;
        return (
          <li key={track.id}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-xs"
              style={{ color: active ? "var(--pa-accent)" : "var(--pa-ink-muted)", fontWeight: active ? 600 : 400 }}
            >
              <span className="w-4 shrink-0 text-right tabular-nums" style={{ color: "var(--pa-ink-faint)" }}>
                {active && playing ? "♪" : i + 1}
              </span>
              <span className="truncate">{trackLabel(track, i, tracks.length)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** 유튜브 썸네일(앨범 표지 대용). 못 불러오면 숨겨서 뒤에 깔린 배경(테마 색)이 보이게 한다. 곡이 바뀌면 key로 새로 만든다. */
function YtThumb({
  videoId,
  quality = "mq",
  className,
  style,
}: {
  videoId: string;
  quality?: "mq" | "hq";
  className?: string;
  style?: React.CSSProperties;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  // 서버에서 그린 <img>가 페이지 준비(hydration) 전에 이미 실패하면 onError가 안 불린다 — 준비된 뒤 한 번 더 확인한다.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) img.style.visibility = "hidden";
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={youTubeThumbnailUrl(videoId, quality)}
      alt=""
      onError={(e) => (e.currentTarget.style.visibility = "hidden")}
      className={className}
      style={style}
      draggable={false}
    />
  );
}

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 재생 진행바 — 누른 위치로 곡을 옮긴다. 곡 길이를 아직 모르면(재생 전) 비어 있다. */
function ProgressBar({ current, duration, onSeek }: { current: number; duration: number; onSeek: (fraction: number) => void }) {
  const ratio = duration > 0 ? Math.min(1, current / duration) : 0;
  return (
    <div className="flex shrink-0 flex-col gap-1">
      <button
        type="button"
        aria-label="재생 위치 옮기기"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          onSeek((e.clientX - rect.left) / rect.width);
        }}
        className="relative flex h-3 w-full items-center"
      >
        <span className="h-1 w-full rounded-full" style={{ backgroundColor: "var(--pa-line)" }} />
        <span className="absolute left-0 h-1 rounded-full" style={{ width: `${ratio * 100}%`, backgroundColor: "var(--pa-accent)" }} />
        <span
          className="absolute h-2.5 w-2.5 rounded-full"
          style={{ left: `calc(${ratio * 100}% - 5px)`, backgroundColor: "var(--pa-accent)", opacity: duration > 0 ? 1 : 0 }}
        />
      </button>
      <div className="flex justify-between text-[10px] tabular-nums" style={{ color: "var(--pa-ink-faint)" }}>
        <span>{formatTime(current)}</span>
        <span>{duration > 0 ? formatTime(duration) : "--:--"}</span>
      </div>
    </div>
  );
}

/** 레코드판 가운데 라벨 — 지금 곡의 유튜브 썸네일을 앨범 표지처럼 붙인다. 못 불러오면 테마 강조색 라벨. */
function LpLabel({ videoId }: { videoId: string }) {
  return (
    <div
      className="absolute top-1/2 left-1/2 overflow-hidden rounded-full"
      style={{
        width: "36%",
        height: "36%",
        transform: "translate(-50%, -50%)",
        backgroundColor: "var(--pa-accent)",
        boxShadow: "0 0 0 1.5px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.12)",
      }}
    >
      <YtThumb videoId={videoId} className="h-full w-full object-cover" />
      {/* 가운데 축 구멍 */}
      <div
        className="absolute top-1/2 left-1/2 rounded-full"
        style={{
          width: "12%",
          height: "12%",
          transform: "translate(-50%, -50%)",
          backgroundColor: "#e9e6df",
          boxShadow: "inset 0 1px 2px rgba(0,0,0,0.6)",
        }}
      />
    </div>
  );
}

/**
 * 턴테이블 한 판: 판(결 + 라벨)은 재생 중에만 돌고, 빛 반사는 돌지 않고 제자리에 있어서
 * 판이 도는 게 더 실감 나게 보인다. 바늘은 재생하면 판 위로 내려오고 멈추면 올라간다.
 * 좌표는 100x100 정사각형 기준 — 판 중심 (42,54) 반지름 40, 바늘 축 (88,12).
 */
function LpDeck({ videoId, playing }: { videoId: string; playing: boolean }) {
  return (
    <div className="relative" style={{ width: "min(88cqw, 100cqh)", aspectRatio: "1 / 1" }}>
      {/* 플래터(판 받침) */}
      <div
        className="absolute rounded-full"
        style={{ left: "0.5%", top: "12.5%", width: "83%", height: "83%", backgroundColor: "#2a2a2e", boxShadow: "0 6px 16px rgba(0,0,0,0.28)" }}
      />
      <div
        className={`pa-lp-disc absolute rounded-full ${playing ? "pa-lp-playing" : ""}`}
        style={{
          left: "2%",
          top: "14%",
          width: "80%",
          height: "80%",
          background: [
            // 라벨 바깥 무음 구간(dead wax)
            "radial-gradient(circle, transparent 35%, #101012 35.5%, #101012 40%, transparent 40.5%)",
            // 가장자리 테두리
            "radial-gradient(circle, transparent 96%, #0a0a0b 97%)",
            // 소리골 결
            "repeating-radial-gradient(circle, #141416 0px, #141416 1.4px, #1f1f23 1.9px, #141416 2.6px)",
          ].join(", "),
        }}
      >
        <LpLabel key={videoId} videoId={videoId} />
      </div>
      {/* 빛 반사 — 판과 함께 돌지 않는다 */}
      <div
        className="pointer-events-none absolute rounded-full"
        style={{
          left: "2%",
          top: "14%",
          width: "80%",
          height: "80%",
          background:
            "conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.13) 28deg, transparent 62deg, transparent 180deg, rgba(255,255,255,0.1) 208deg, transparent 242deg)",
          WebkitMaskImage: "radial-gradient(circle, transparent 36%, #000 37%)",
          maskImage: "radial-gradient(circle, transparent 36%, #000 37%)",
        }}
      />
      {/* 바늘(톤암) */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" aria-hidden>
        <circle cx="88" cy="12" r="6.5" fill="#3a3a3f" />
        <circle cx="88" cy="12" r="4" fill="#c9c9ce" />
        <g
          style={{
            transformBox: "view-box",
            transformOrigin: "88px 12px",
            transform: `rotate(${playing ? 22 : 0}deg)`,
            transition: "transform 0.9s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        >
          <rect x="85.5" y="1.5" width="5" height="5.5" rx="1" fill="#55555b" />
          <path d="M88 12 L88 52 L85.5 58" fill="none" stroke="#d8d8dc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="82" y="57" width="6" height="4" rx="0.8" fill="#8a8a90" transform="rotate(-22 85 59)" />
        </g>
        <circle cx="88" cy="12" r="1.6" fill="#6e6e74" />
      </svg>
    </div>
  );
}

/**
 * 카세트 테이프. 좌표는 실제 카세트 비율인 100x63 기준.
 * 재생 중엔 두 릴이 돌고, 곡이 진행될수록 왼쪽 테이프는 줄고 오른쪽 테이프는 늘어난다.
 * 곡 제목은 라벨에 손글씨처럼 적힌다(테마의 손글씨 글꼴, 없으면 이서윤체).
 */
function CassetteDeck({ title, playing, progress }: { title: string; playing: boolean; progress: number }) {
  const p = Math.max(0, Math.min(1, progress));
  const reelY = 27;
  const reel = (cx: number, tapeR: number) => (
    <g key={cx}>
      <circle cx={cx} cy={reelY} r={tapeR} fill="#4a3426" style={{ transition: "r 0.5s linear" }} />
      <g className={`pa-lp-disc ${playing ? "pa-lp-playing" : ""}`} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <circle cx={cx} cy={reelY} r={3.4} fill="#ece6da" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <rect
            key={a}
            x={cx - 0.45}
            y={reelY - 3.4}
            width={0.9}
            height={1.3}
            fill="#2a282c"
            transform={`rotate(${a} ${cx} ${reelY})`}
          />
        ))}
        <circle cx={cx} cy={reelY} r={1.2} fill="#2a282c" />
      </g>
    </g>
  );
  const screw = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y} r={1.5} fill="#8d8a92" />
      <line x1={x - 0.9} y1={y} x2={x + 0.9} y2={y} stroke="#4a484e" strokeWidth={0.45} />
    </g>
  );

  return (
    <div
      className="relative"
      style={{
        width: "min(100cqw, 158cqh)",
        aspectRatio: "100 / 63",
        containerType: "inline-size",
        filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.22))",
      }}
    >
      <svg viewBox="0 0 100 63" className="absolute inset-0 h-full w-full" aria-hidden>
        <rect x="0.5" y="0.5" width="99" height="62" rx="4" fill="#2e2c31" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
        {[screw(4, 4), screw(96, 4), screw(4, 59), screw(96, 59)]}
        {/* 라벨 */}
        <rect x="7" y="5" width="86" height="38" rx="2" fill="#f5efe3" />
        <line x1="12" y1="16.5" x2="88" y2="16.5" stroke="#d6ccba" strokeWidth="0.35" />
        <rect x="7" y="37" width="86" height="3" style={{ fill: "var(--pa-accent)" }} />
        <rect x="7" y="40.4" width="86" height="1.1" style={{ fill: "var(--pa-accent)", opacity: 0.45 }} />
        <text x="10.5" y="30" fontSize="6" fontWeight="700" fill="#2e2c31" fontFamily="sans-serif">
          A
        </text>
        {/* 창과 릴 */}
        <rect x="27" y="19.5" width="46" height="15" rx="7.5" fill="#1c1b1f" stroke="#bfb6a6" strokeWidth="0.5" />
        {reel(38, 3.6 + 3.6 * (1 - p))}
        {reel(62, 3.6 + 3.6 * p)}
        <rect x="27" y="19.5" width="46" height="15" rx="7.5" fill="rgba(255,255,255,0.05)" />
        {/* 아래쪽 헤드 부분 */}
        <path d="M20 63 L25 48 L75 48 L80 63 Z" fill="#3a383e" />
        <circle cx="32" cy="55.5" r="1.7" fill="#151417" />
        <circle cx="68" cy="55.5" r="1.7" fill="#151417" />
        <rect x="44.2" y="54" width="2.2" height="2.8" rx="0.4" fill="#151417" />
        <rect x="53.6" y="54" width="2.2" height="2.8" rx="0.4" fill="#151417" />
        {screw(50, 59)}
      </svg>
      {/* 라벨에 손글씨로 적힌 곡 제목 */}
      <div
        className="absolute truncate text-center"
        style={{
          left: "12%",
          right: "12%",
          top: "10%",
          height: "15%",
          lineHeight: "1.5",
          fontSize: "5.2cqw",
          color: "#2e2c31",
          fontFamily: "var(--font-hand, 'IsYun'), 'IsYun', var(--font-body, sans-serif)",
        }}
      >
        {title}
      </div>
    </div>
  );
}

/**
 * CD 플레이어: 앨범 표지가 끼워진 CD 케이스 뒤에서 CD가 빠져나와 있다. 재생하면 CD가 더 나오며 돌고,
 * 멈추면 다시 들어간다. CD 앞면엔 앨범 그림이 인쇄돼 있어 도는 게 보이고, 무지갯빛 반사는 돌지 않는다.
 * 가로:세로 = 150:100. 케이스 폭 66.7%, CD 지름은 높이의 94%(= 폭의 62.7%).
 */
function CdDeck({ videoId, playing }: { videoId: string; playing: boolean }) {
  return (
    <div className="relative" style={{ width: "min(100cqw, 150cqh)", aspectRatio: "150 / 100" }}>
      {/* CD — 멈춤: 25% 나옴, 재생: 50% 나옴 */}
      <div
        className="absolute"
        style={{
          top: "3%",
          width: "62.7%",
          aspectRatio: "1 / 1",
          left: playing ? "35.3%" : "19.7%",
          transition: "left 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
          filter: "drop-shadow(0 3px 8px rgba(0,0,0,0.25))",
        }}
      >
        <div
          className={`pa-lp-disc absolute inset-0 overflow-hidden rounded-full ${playing ? "pa-lp-playing" : ""}`}
          style={{
            background:
              "conic-gradient(from 30deg, #d9dde3, #f4f5f7, #c9ced6, #eef0f3, #d9dde3, #f6f7f9, #cfd4db, #d9dde3)",
          }}
        >
          <YtThumb key={videoId} videoId={videoId} className="absolute inset-0 h-full w-full object-cover" />
        </div>
        {/* 무지갯빛 반사 — 돌지 않는다 */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              "conic-gradient(from 200deg, transparent 0deg, rgba(255,120,200,0.28) 20deg, rgba(120,200,255,0.3) 45deg, rgba(160,255,170,0.24) 65deg, transparent 90deg, transparent 180deg, rgba(255,230,120,0.22) 200deg, rgba(150,170,255,0.26) 225deg, transparent 250deg)",
            mixBlendMode: "screen",
          }}
        />
        {/* 가운데 투명 허브와 구멍, 바깥 은색 테두리 */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle, transparent 7%, rgba(220,224,230,0.95) 7.5%, rgba(235,238,242,0.7) 17%, rgba(255,255,255,0.35) 22%, transparent 22.5%)",
            boxShadow: "inset 0 0 0 1.5px rgba(200,205,212,0.9)",
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 rounded-full"
          style={{ width: "14%", height: "14%", transform: "translate(-50%, -50%)", backgroundColor: "var(--pa-paper, #fff)", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.35)" }}
        />
      </div>
      {/* 케이스 */}
      <div
        className="absolute top-0 left-0 h-full overflow-hidden"
        style={{
          width: "66.7%",
          borderRadius: 3,
          background: "linear-gradient(135deg, var(--pa-accent), var(--pa-accent-filled))",
          boxShadow: "0 4px 12px rgba(0,0,0,0.22), inset 0 0 0 1px rgba(255,255,255,0.35)",
        }}
      >
        <span className="absolute inset-0 flex items-center justify-center text-2xl" style={{ color: "rgba(255,255,255,0.75)" }}>
          ♪
        </span>
        <YtThumb
          key={videoId}
          videoId={videoId}
          quality="hq"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: "scale(1.34)" }}
        />
        {/* 케이스 왼쪽 경첩과 플라스틱 광택 */}
        <div className="absolute top-0 bottom-0 left-0" style={{ width: "7%", background: "linear-gradient(90deg, rgba(0,0,0,0.35), rgba(0,0,0,0.08))" }} />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(125deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.08) 38%, transparent 40%)" }}
        />
      </div>
    </div>
  );
}

const IPOD_WHEEL_ICON = "#a3a4a9";

/**
 * 아이팟 클래식: 위쪽 화면에 지금 곡(표지·제목·n of N·진행바), 아래 클릭휠이 실제로 동작한다.
 * ⏮/⏭ 이전·다음 곡, ▶❚❚와 가운데 버튼 재생/정지, MENU는 화면을 곡 목록으로 바꾼다(곡을 누르면 그 곡을 틀고 돌아온다).
 * 가로:세로 = 60:100. 글자·간격은 기기 폭 기준(cqw)이라 크기를 바꿔도 비율이 유지된다.
 */
function IpodDevice({
  tracks,
  current,
  videoId,
  playing,
  progress,
  onToggle,
  onPrev,
  onNext,
  onSelect,
}: {
  tracks: MusicTrack[];
  current: number;
  videoId: string;
  playing: boolean;
  progress: { current: number; duration: number };
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (i: number) => void;
}) {
  const [menu, setMenu] = useState(false);
  const ratio = progress.duration > 0 ? Math.min(1, progress.current / progress.duration) : 0;
  const title = trackLabel(tracks[current], current, tracks.length) || "재생할 곡";
  const wheelButton = "absolute flex items-center justify-center";

  return (
    <div className="relative" style={{ width: "min(100cqw, 60cqh)", aspectRatio: "60 / 100", containerType: "inline-size" }}>
      {/* 본체 */}
      <div
        className="absolute inset-0"
        style={{
          borderRadius: "9cqw",
          background: "linear-gradient(150deg, #fbfbfc, #dcdde1)",
          boxShadow: "0 6px 16px rgba(0,0,0,0.2), inset 0 0 0 1px #c6c7cc, inset 0 2px 1px rgba(255,255,255,0.9)",
        }}
      />
      {/* 화면 */}
      <div
        className="absolute"
        style={{ left: "9%", right: "9%", top: "5.5%", height: "39%", borderRadius: "3cqw", background: "#1d1d20", padding: "2.2cqw" }}
      >
        <div
          className="flex h-full w-full flex-col overflow-hidden"
          style={{ borderRadius: "1.5cqw", background: "linear-gradient(#f6f8fa, #dfe5ec)", color: "#141416" }}
        >
          <div
            className="flex shrink-0 items-center justify-between"
            style={{
              height: "10cqw",
              padding: "0 2.2cqw",
              fontSize: "4.2cqw",
              fontWeight: 600,
              background: "linear-gradient(#eef2f6, #c8d2dd)",
              borderBottom: "1px solid #a9b4c0",
            }}
          >
            <span style={{ width: "6cqw" }}>{playing ? "▶" : "❚❚"}</span>
            <span>{menu ? "Songs" : "Now Playing"}</span>
            <span
              className="relative"
              style={{ width: "6cqw", height: "3cqw", border: "1px solid #3d3d42", borderRadius: "0.6cqw", padding: "0.4cqw" }}
            >
              <span className="block h-full" style={{ width: "70%", backgroundColor: "#5fbf4f" }} />
            </span>
          </div>
          {menu ? (
            <ol className="no-scrollbar min-h-0 flex-1 overflow-auto" style={{ fontSize: "4.4cqw" }}>
              {tracks.map((track, i) => (
                <li key={track.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(i);
                      setMenu(false);
                    }}
                    className="flex w-full items-center justify-between text-left"
                    style={{
                      padding: "1.1cqw 2.4cqw",
                      background: i === current ? "linear-gradient(#6aa7ea, #2f6fc7)" : "transparent",
                      color: i === current ? "#fff" : "#141416",
                      fontWeight: i === current ? 600 : 400,
                    }}
                  >
                    <span className="min-w-0 truncate">{trackLabel(track, i, tracks.length) || "재생할 곡"}</span>
                    <span style={{ opacity: 0.7 }}>›</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col" style={{ padding: "2.4cqw", gap: "2cqw" }}>
              <div className="flex min-h-0 flex-1 items-center" style={{ gap: "3cqw" }}>
                <div
                  className="relative shrink-0 overflow-hidden"
                  style={{
                    width: "28cqw",
                    aspectRatio: "1 / 1",
                    background: "linear-gradient(135deg, var(--pa-accent), var(--pa-accent-filled))",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                  }}
                >
                  <YtThumb key={videoId} videoId={videoId} className="absolute inset-0 h-full w-full object-cover" />
                </div>
                <div className="flex min-w-0 flex-col" style={{ gap: "1cqw" }}>
                  <span className="line-clamp-2 font-semibold" style={{ fontSize: "4.8cqw", lineHeight: 1.25 }}>
                    {title}
                  </span>
                  <span style={{ fontSize: "3.8cqw", color: "#5b6068" }}>
                    {current + 1} of {tracks.length}
                  </span>
                </div>
              </div>
              <div className="shrink-0">
                <div style={{ height: "2.4cqw", border: "1px solid #7d8591", background: "#f2f4f7" }}>
                  <div className="h-full" style={{ width: `${ratio * 100}%`, background: "linear-gradient(#7fb2ec, #2f6fc7)" }} />
                </div>
                <div className="flex justify-between tabular-nums" style={{ fontSize: "3.6cqw", marginTop: "0.8cqw", color: "#3d424a" }}>
                  <span>{formatTime(progress.current)}</span>
                  <span>{progress.duration > 0 ? `-${formatTime(progress.duration - progress.current)}` : "--:--"}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* 클릭휠 */}
      <div
        className="absolute"
        style={{
          left: "12%",
          width: "76%",
          top: "52%",
          aspectRatio: "1 / 1",
          borderRadius: "50%",
          background: "linear-gradient(#ffffff, #eeeef0)",
          boxShadow: "inset 0 0 0 1px #cfd0d4, 0 1px 2px rgba(0,0,0,0.08)",
        }}
      >
        <button
          type="button"
          aria-label="메뉴"
          onClick={() => setMenu((m) => !m)}
          className={wheelButton}
          style={{ left: "30%", right: "30%", top: "3%", height: "22%", fontSize: "4.6cqw", fontWeight: 700, color: IPOD_WHEEL_ICON, letterSpacing: "0.04em" }}
        >
          MENU
        </button>
        <button type="button" aria-label="이전 곡" onClick={onPrev} className={wheelButton} style={{ left: "3%", top: "30%", width: "22%", height: "40%" }}>
          <svg width="30%" viewBox="0 0 24 24" fill={IPOD_WHEEL_ICON} style={{ transform: "scaleX(-1)" }}>
            <path d="M3 5l8 7-8 7V5zm9 0l8 7-8 7V5z" />
          </svg>
        </button>
        <button type="button" aria-label="다음 곡" onClick={onNext} className={wheelButton} style={{ right: "3%", top: "30%", width: "22%", height: "40%" }}>
          <svg width="30%" viewBox="0 0 24 24" fill={IPOD_WHEEL_ICON}>
            <path d="M3 5l8 7-8 7V5zm9 0l8 7-8 7V5z" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="재생/정지"
          onClick={onToggle}
          className={wheelButton}
          style={{ left: "30%", right: "30%", bottom: "3%", height: "22%" }}
        >
          <svg width="34%" viewBox="0 0 30 16" fill={IPOD_WHEEL_ICON}>
            <path d="M1 1l10 7-10 7V1z" />
            <rect x="17" y="1" width="4" height="14" />
            <rect x="24" y="1" width="4" height="14" />
          </svg>
        </button>
        {/* 가운데 버튼 */}
        <button
          type="button"
          aria-label={playing ? "정지" : "재생"}
          onClick={onToggle}
          className="absolute top-1/2 left-1/2 rounded-full"
          style={{
            width: "38%",
            height: "38%",
            transform: "translate(-50%, -50%)",
            background: "linear-gradient(#f3f3f5, #e2e3e6)",
            boxShadow: "inset 0 0 0 1px #c9cacf, 0 1px 1px rgba(255,255,255,0.9)",
          }}
        />
      </div>
    </div>
  );
}

/** 재생 상태와 조작. 위젯은 스스로 만들고, 네비게이션은 페이지를 넘어가도 재생이 이어지도록 루트의 NavMusicProvider가 들고 있다. */
export interface MusicController {
  playing: boolean;
  index: number;
  progress: { current: number; duration: number };
  toggle: () => void;
  playAt: (i: number) => void;
  next: () => void;
  prev: () => void;
  seek: (fraction: number) => void;
}

/**
 * 뮤직 플레이어의 겉모습(디자인·곡 목록)만 그린다. 실제 유튜브 플레이어는 들고 있지 않아서,
 * 위젯(MusicPlayerRender)과 네비게이션 드롭다운이 같은 모습을 각자의 재생 상태로 쓸 수 있다.
 */
export function MusicPlayerView({
  settings,
  tracks,
  videoIds,
  controller,
  defaultSkin = "lp",
}: {
  settings: MusicPlaylistSettings;
  /** playableTracks로 추린, 재생 가능한 곡(1곡 이상). */
  tracks: MusicTrack[];
  videoIds: string[];
  controller: MusicController;
  defaultSkin?: MusicSkin;
}) {
  const { playing, index, progress, toggle, playAt, next, prev, seek } = controller;
  const skin = settings.skin ?? defaultSkin;
  const multi = tracks.length > 1;
  const current = Math.min(index, tracks.length - 1);
  const title = trackLabel(tracks[current], current, tracks.length);
  const showList = multi && settings.showTrackList !== false;
  const horizontal = showList && settings.listLayout === "horizontal";
  const transport = (size: number) => (
    <Transport playing={playing} multi={multi} size={size} onToggle={toggle} onPrev={prev} onNext={next} />
  );

  let player: React.ReactNode;
  if (skin === "card") {
    player = (
      <>
        {/* 표지는 남은 칸의 가로·세로 중 짧은 쪽에 맞춘 정사각형 */}
        <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
          <div
            className="relative overflow-hidden"
            style={{
              width: "min(100cqw, 100cqh)",
              aspectRatio: "1 / 1",
              borderRadius: "calc(var(--pa-radius, 12px) * 0.75)",
              background: "linear-gradient(135deg, var(--pa-accent), var(--pa-accent-filled))",
              boxShadow: playing ? "0 10px 24px rgba(0,0,0,0.22)" : "0 4px 12px rgba(0,0,0,0.12)",
              transition: "box-shadow 0.4s",
            }}
          >
            <span className="absolute inset-0 flex items-center justify-center text-3xl" style={{ color: "rgba(255,255,255,0.75)" }}>
              ♪
            </span>
            {/* hq 썸네일의 위아래 검은 띠를 1.34배 확대로 잘라낸다 */}
            <YtThumb
              key={videoIds[current]}
              videoId={videoIds[current]}
              quality="hq"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ transform: "scale(1.34)" }}
            />
          </div>
        </div>
        <div className="flex shrink-0 items-baseline justify-between gap-2">
          <span className="min-w-0 truncate text-sm font-medium" style={{ color: "var(--pa-ink)" }}>
            {title || "재생할 곡"}
          </span>
          {multi && (
            <span className="shrink-0 text-[11px] tabular-nums" style={{ color: "var(--pa-ink-faint)" }}>
              {current + 1} / {tracks.length}
            </span>
          )}
        </div>
        <ProgressBar current={progress.current} duration={progress.duration} onSeek={seek} />
        <div className="flex shrink-0 justify-center">{transport(40)}</div>
      </>
    );
  } else if (skin === "cassette") {
    player = (
      <>
        {/* 카세트는 실제 비율(100:63)을 지키며 남은 칸에 맞춘다 */}
        <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
          <CassetteDeck
            title={title || "재생할 곡"}
            playing={playing}
            progress={progress.duration > 0 ? progress.current / progress.duration : 0}
          />
        </div>
        {transport(36)}
      </>
    );
  } else if (skin === "ipod") {
    player = (
      // 아이팟은 화면에 제목·진행바가 있고 클릭휠이 버튼 역할을 해서, 아래 재생 버튼·제목을 따로 두지 않는다.
      <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <IpodDevice
          tracks={tracks}
          current={current}
          videoId={videoIds[current]}
          playing={playing}
          progress={progress}
          onToggle={toggle}
          onPrev={prev}
          onNext={next}
          onSelect={playAt}
        />
      </div>
    );
  } else if (skin === "cd") {
    player = (
      <>
        <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
          <CdDeck videoId={videoIds[current]} playing={playing} />
        </div>
        {transport(36)}
        {title && (
          <span className="max-w-full shrink-0 truncate px-2 text-xs" style={{ color: "var(--pa-ink-muted)" }}>
            {title}
          </span>
        )}
      </>
    );
  } else if (skin === "simple") {
    player = (
      <>
        {transport(56)}
        {title && (
          <span className="max-w-full truncate px-2 text-xs" style={{ color: "var(--pa-ink-muted)" }}>
            {title}
          </span>
        )}
      </>
    );
  } else if (skin === "mp3") {
    player = (
      <div className="flex items-center gap-3">
        {transport(40)}
        <div className="flex min-w-0 flex-grow flex-col gap-1">
          <span className="truncate text-sm" style={{ color: "var(--pa-ink)" }}>
            {title || "재생할 곡"}
          </span>
          <div className="flex items-end gap-0.5" style={{ height: 12 }}>
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                style={{
                  width: 3,
                  height: playing ? "100%" : 4,
                  transformOrigin: "bottom",
                  backgroundColor: "var(--pa-accent)",
                  opacity: playing ? 0.5 + i * 0.12 : 0.35,
                  animation: playing ? `pa-eq ${0.6 + i * 0.1}s ease-in-out infinite alternate` : "none",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  } else {
    player = (
      <>
        {/* 턴테이블은 남은 칸의 가로·세로 중 짧은 쪽에 맞춘 정사각형 — 곡 목록이 있어도 찌그러지지 않게 컨테이너 크기 단위를 쓴다. */}
        <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
          <LpDeck videoId={videoIds[current]} playing={playing} />
        </div>
        {transport(36)}
        {title && (
          <span className="max-w-full shrink-0 truncate px-2 text-xs" style={{ color: "var(--pa-ink-muted)" }}>
            {title}
          </span>
        )}
      </>
    );
  }

  // LP·앨범 카드는 판/표지가 남은 칸을 채우며 커지고, 심플·mp3는 필요한 만큼만 차지한다.
  const playerGrows = skin === "lp" || skin === "card" || skin === "cassette" || skin === "cd" || skin === "ipod";
  // 세로형에서 심플·mp3는 플레이어가 작으니 곡 목록이 남은 칸을 다 쓰게 한다.
  const playerFills = !showList || horizontal || playerGrows;
  const playerClass = [
    "flex min-h-0 min-w-0 flex-col gap-2",
    playerFills ? "flex-1" : "shrink-0",
    skin === "lp" || skin === "simple" || skin === "cassette" || skin === "cd" || skin === "ipod" ? "items-center" : "",
    playerFills && !playerGrows ? "justify-center" : "",
  ].join(" ");

  return (
    <div className={`flex h-full w-full gap-3 p-3 ${horizontal ? "flex-row" : "flex-col"}`}>
      <div className={playerClass}>{player}</div>
      {showList && (
        <div
          className={
            horizontal
              ? "flex min-h-0 w-[45%] shrink-0 flex-col border-l pl-3"
              : `flex min-h-0 w-full flex-col ${playerGrows ? "max-h-[40%] shrink-0" : "flex-1"}`
          }
          style={horizontal ? { borderColor: "var(--pa-line)" } : undefined}
        >
          <TrackList tracks={tracks} current={current} playing={playing} onSelect={playAt} divider={!horizontal} />
        </div>
      )}
    </div>
  );
}

export function MusicPlayerRender({ config }: WidgetRenderProps<MusicPlayerConfig>) {
  const { tracks, videoIds } = playableTracks(config);
  const { containerRef, ...controller } = useYouTubePlaylist(videoIds, {
    trackProgress: skinNeedsProgress(config.skin ?? "lp"),
  });

  if (tracks.length === 0) return <WidgetPlaceholder text="곡을 추가하세요" />;

  return (
    <div className={widgetCardClassName("relative h-full w-full border", config)} style={widgetCardStyle(config)}>
      <div
        ref={containerRef}
        style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none", overflow: "hidden" }}
      />
      <MusicPlayerView settings={config} tracks={tracks} videoIds={videoIds} controller={controller} />
    </div>
  );
}
