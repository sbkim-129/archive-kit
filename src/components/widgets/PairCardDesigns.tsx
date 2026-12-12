import type { CSSProperties, ReactNode } from "react";
import { dDay } from "@/lib/date";
import type { SyncedPair } from "@/lib/notion/types";
import { CoverImg, type ImageDisplayConfig } from "./image-display";

/**
 * 프로필·페어 바로가기 위젯이 함께 쓰는 카드 디자인. "default"는 각 위젯의 원래 모양이고,
 * 나머지는 여기서 그린다. 위젯 크기에 맞춰 글자·여백이 같이 커지고 작아지도록(컨테이너 단위 cqh/cqw)
 * 만들었다 — 편집기에서 크기를 바꾸면 모양이 그대로 늘거나 줄어든다.
 */
export type PairCardDesign = "default" | "idcard" | "ticket" | "polaroid" | "duo";

export interface PairCardDesignConfig {
  /** 비우면 "default"(원래 모양). */
  cardDesign?: PairCardDesign;
}

export const PAIR_CARD_DESIGN_OPTIONS: { id: PairCardDesign; label: string }[] = [
  { id: "default", label: "기본" },
  { id: "idcard", label: "명함 · ID 카드" },
  { id: "ticket", label: "티켓 · 탑승권" },
  { id: "polaroid", label: "폴라로이드" },
  { id: "duo", label: "두 캐릭터 대칭" },
];

/** 사진을 쓰는 디자인인지(설정 폼에서 사진 옵션을 보여줄지 정할 때). */
export function designUsesPhoto(design: PairCardDesign) {
  return design === "idcard" || design === "polaroid";
}

/** 페어 ID로 늘 같은 값이 나오는 작은 숫자열(일련번호·바코드 무늬용). */
function idDigits(id: string): number[] {
  return id
    .replace(/[^0-9a-f]/gi, "")
    .split("")
    .map((c) => parseInt(c, 16));
}

function serialOf(pair: SyncedPair) {
  const digits = idDigits(pair.id).slice(-4);
  return digits
    .map((d) => d % 10)
    .join("")
    .padStart(4, "0");
}

function dDayText(pair: SyncedPair) {
  const days = dDay(pair.startDate);
  return days === null ? null : `D+${days}`;
}

function Barcode({ pair }: { pair: SyncedPair }) {
  // 페어 ID 숫자로 굵기가 정해지는 막대들이 남는 폭을 꽉 채운다(페어마다 무늬가 다르고, 늘 같다).
  const digits = idDigits(pair.id);
  const bars = Array.from({ length: 44 }, (_, i) => digits[i % digits.length] ?? 1);
  return (
    <div className="flex h-full min-w-0 flex-1 items-stretch overflow-hidden" style={{ gap: "0.6cqw" }} aria-hidden>
      {bars.map((d, i) => (
        <span key={i} style={{ flex: 1 + (d % 3), background: "var(--pa-ink)", opacity: i % 5 === 4 ? 0.35 : 0.85 }} />
      ))}
    </div>
  );
}

/** 사진이 없을 때 대신 보이는 칸: 테마 포인트 색 그라데이션 + 두 캐릭터 이니셜. */
function PhotoFallback({ pair }: { pair: SyncedPair }) {
  const initials = [pair.userCharacter, pair.partnerCharacter].map((n) => n.trim().slice(0, 1)).join("");
  return (
    <div
      className="flex h-full w-full items-center justify-center"
      style={{
        background:
          "linear-gradient(135deg, var(--pa-accent-filled), color-mix(in srgb, var(--pa-accent-filled) 45%, #fff))",
        color: "#fff",
        fontFamily: "var(--font-heading)",
        fontSize: "clamp(12px, 9cqh, 40px)",
      }}
    >
      {initials || "♡"}
    </div>
  );
}

function Photo({ pair, config, style }: { pair: SyncedPair; config: ImageDisplayConfig; style?: CSSProperties }) {
  const shown = Boolean(pair.coverPath) && !config.imageHidden;
  return (
    <div className="shrink-0 overflow-hidden" style={style}>
      {shown ? (
        <CoverImg path={pair.coverPath} config={config} className="h-full w-full" />
      ) : (
        <PhotoFallback pair={pair} />
      )}
    </div>
  );
}

/** 위젯 칸을 꽉 채우고, 안쪽 글자가 칸 크기(cqh·cqw)를 기준으로 커지게 하는 바깥 틀. */
function Frame({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="h-full w-full" style={{ containerType: "size" }}>
      <div className="relative flex h-full w-full overflow-hidden" style={style}>
        {children}
      </div>
    </div>
  );
}

const paperCard: CSSProperties = {
  background: "var(--pa-card, var(--pa-paper))",
  color: "var(--pa-ink)",
  border: "1px solid var(--pa-line)",
  borderRadius: "var(--pa-radius)",
};

function IdCard({ pair, config }: { pair: SyncedPair; config: ImageDisplayConfig }) {
  const rows: [string, string][] = [
    ["이름", pair.name],
    ["캐릭터", `${pair.userCharacter} · ${pair.partnerCharacter}`],
    ["관계", pair.relationship || "-"],
    ["시작", pair.startDate ?? "-"],
  ];
  if (pair.keywords.length > 0) rows.push(["키워드", pair.keywords.join(" · ")]);
  return (
    <Frame style={{ ...paperCard, flexDirection: "column" }}>
      <div
        className="flex shrink-0 items-center justify-between"
        style={{
          background: "var(--pa-accent-filled)",
          color: "#fff",
          padding: "2.5cqh 4cqw",
          fontSize: "clamp(8px, 6cqh, 13px)",
          letterSpacing: "0.12em",
        }}
      >
        <span>PAIR ID</span>
        <span style={{ fontFamily: "ui-monospace, monospace" }}>No.{serialOf(pair)}</span>
      </div>
      <div className="flex min-h-0 flex-1" style={{ gap: "4cqw", padding: "4cqh 4cqw 2cqh" }}>
        <Photo
          pair={pair}
          config={config}
          style={{ height: "100%", aspectRatio: "3 / 4", borderRadius: 4, border: "1px solid var(--pa-line)" }}
        />
        <div
          className="grid min-w-0 flex-1 content-center"
          style={{ gridTemplateColumns: "auto 1fr", columnGap: "3cqw", rowGap: "1.2cqh" }}
        >
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <span style={{ color: "var(--pa-ink-faint)", fontSize: "clamp(8px, 5.5cqh, 12px)" }}>{label}</span>
              <span className="truncate" style={{ fontSize: "clamp(9px, 6.5cqh, 15px)" }}>
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex shrink-0 items-center" style={{ height: "12cqh", gap: "3cqw", padding: "0 4cqw 3cqh" }}>
        <Barcode pair={pair} />
        {dDayText(pair) && (
          <span
            style={{
              fontFamily: "ui-monospace, monospace",
              fontSize: "clamp(9px, 7cqh, 16px)",
              color: "var(--pa-accent)",
            }}
          >
            {dDayText(pair)}
          </span>
        )}
      </div>
    </Frame>
  );
}

function Ticket({ pair }: { pair: SyncedPair }) {
  const small: CSSProperties = {
    fontSize: "clamp(8px, 6.5cqh, 13px)",
    letterSpacing: "0.12em",
    color: "var(--pa-ink-faint)",
  };
  const notch: CSSProperties = {
    position: "absolute",
    left: "72%",
    width: "7cqh",
    height: "7cqh",
    minWidth: 10,
    minHeight: 10,
    borderRadius: "50%",
    background: "var(--pa-bg)",
    border: "1px solid var(--pa-line)",
    transform: "translateX(-50%)",
  };
  return (
    <Frame style={{ ...paperCard, overflow: "visible" }}>
      <div className="flex min-w-0 flex-col justify-between" style={{ width: "72%", padding: "6cqh 5cqw" }}>
        <span style={{ ...small, color: "var(--pa-accent)" }}>BOARDING PASS</span>
        <div className="flex items-center" style={{ gap: "3cqw" }}>
          <div className="flex min-w-0 flex-col">
            <span
              className="truncate"
              style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(12px, 14cqh, 34px)" }}
            >
              {pair.userCharacter}
            </span>
            <span style={small}>FROM</span>
          </div>
          <div className="flex flex-1 items-center" style={{ color: "var(--pa-accent)", minWidth: 24 }}>
            <span className="flex-1" style={{ borderTop: "1px dashed var(--pa-line)" }} />
            <span style={{ fontSize: "clamp(10px, 10cqh, 22px)", padding: "0 1cqw" }}>✈</span>
            <span className="flex-1" style={{ borderTop: "1px dashed var(--pa-line)" }} />
          </div>
          <div className="flex min-w-0 flex-col items-end">
            <span
              className="truncate"
              style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(12px, 14cqh, 34px)" }}
            >
              {pair.partnerCharacter}
            </span>
            <span style={small}>TO</span>
          </div>
        </div>
        <div className="flex justify-between" style={{ ...small, letterSpacing: "0.04em" }}>
          <span className="truncate">{pair.name}</span>
          <span className="shrink-0">{pair.startDate ? `${pair.startDate} 출발` : ""}</span>
        </div>
      </div>
      <div
        className="flex min-w-0 flex-1 flex-col items-center justify-center text-center"
        style={{ borderLeft: "2px dashed var(--pa-line)", padding: "4cqh 2cqw", gap: "2cqh" }}
      >
        <span style={small}>SEAT</span>
        <span
          style={{
            fontFamily: "ui-monospace, monospace",
            color: "var(--pa-accent)",
            fontSize: "clamp(10px, 11cqh, 26px)",
          }}
        >
          {dDayText(pair) ?? "♡"}
        </span>
        <span className="w-full truncate" style={{ fontSize: "clamp(8px, 6cqh, 13px)", color: "var(--pa-ink-muted)" }}>
          {pair.relationship}
        </span>
      </div>
      <span style={{ ...notch, top: 0, marginTop: "-3.5cqh", clipPath: "inset(50% 0 0 0)" }} />
      <span style={{ ...notch, bottom: 0, marginBottom: "-3.5cqh", clipPath: "inset(0 0 50% 0)" }} />
    </Frame>
  );
}

function Polaroid({ pair, config, caption }: { pair: SyncedPair; config: ImageDisplayConfig; caption: string }) {
  return (
    <Frame
      style={{
        flexDirection: "column",
        background: "#fdfdfb",
        color: "#3a3632",
        padding: "5cqw 5cqw 0",
        boxShadow: "0 3px 12px rgba(0,0,0,0.15)",
        borderRadius: 3,
      }}
    >
      <Photo pair={pair} config={config} style={{ flex: 1, minHeight: 0, width: "100%" }} />
      <div
        className="flex shrink-0 flex-col items-center justify-center text-center"
        style={{ height: "22cqh", minHeight: 28, fontFamily: "var(--font-hand)" }}
      >
        <span className="w-full truncate" style={{ fontSize: "clamp(11px, 8cqh, 26px)" }}>
          {caption}
        </span>
        {dDayText(pair) && <span style={{ fontSize: "clamp(8px, 5cqh, 15px)", opacity: 0.7 }}>{dDayText(pair)}</span>}
      </div>
    </Frame>
  );
}

function Duo({ pair }: { pair: SyncedPair }) {
  const name: CSSProperties = {
    fontFamily: "var(--font-heading)",
    fontSize: "clamp(13px, min(16cqh, 9cqw), 40px)",
    flex: 1,
    minWidth: 0,
  };
  return (
    <Frame
      style={{
        ...paperCard,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "4cqh",
        padding: "5cqh 6cqw",
      }}
    >
      <div className="flex w-full items-center" style={{ gap: "3cqw" }}>
        <span className="truncate text-right" style={name}>
          {pair.userCharacter}
        </span>
        <div className="flex shrink-0 flex-col items-center" style={{ color: "var(--pa-accent)" }}>
          <span style={{ fontSize: "clamp(14px, 20cqh, 44px)", lineHeight: 1 }}>♡</span>
          {dDayText(pair) && (
            <span
              style={{ fontFamily: "ui-monospace, monospace", fontSize: "clamp(9px, 8cqh, 16px)", marginTop: "1.5cqh" }}
            >
              {dDayText(pair)}
            </span>
          )}
        </div>
        <span className="truncate" style={name}>
          {pair.partnerCharacter}
        </span>
      </div>
      {pair.relationship && (
        <div className="flex w-full items-center" style={{ gap: "3cqw", color: "var(--pa-ink-muted)" }}>
          <span className="flex-1" style={{ borderTop: "1px solid var(--pa-line)" }} />
          <span className="max-w-[70%] truncate" style={{ fontSize: "clamp(10px, 8cqh, 17px)" }}>
            {pair.relationship}
          </span>
          <span className="flex-1" style={{ borderTop: "1px solid var(--pa-line)" }} />
        </div>
      )}
    </Frame>
  );
}

/**
 * "기본"이 아닌 카드 디자인을 그린다. caption은 폴라로이드 아래 손글씨 자리에 쓸 글(위젯마다 다름).
 */
export function PairCardDesignView({
  pair,
  design,
  config,
  caption,
}: {
  pair: SyncedPair;
  design: Exclude<PairCardDesign, "default">;
  config: ImageDisplayConfig;
  caption: string;
}) {
  switch (design) {
    case "idcard":
      return <IdCard pair={pair} config={config} />;
    case "ticket":
      return <Ticket pair={pair} />;
    case "polaroid":
      return <Polaroid pair={pair} config={config} caption={caption} />;
    case "duo":
      return <Duo pair={pair} />;
  }
}
