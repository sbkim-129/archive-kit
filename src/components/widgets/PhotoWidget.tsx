"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { entryImageSrc } from "./image-display";

/**
 * 사진 위젯 — 폴라로이드·필름 스트립(직접 올리기)을 하나로 합친 것. 사진을 직접 올리거나 링크로 붙이고,
 * 틀(폴라로이드·필름·마스킹테이프·둥근 모서리·없음)과 비율, 여러 장일 때 배치(나란히·한 장씩 넘기기)를 고른다.
 * 글 커버를 자동으로 모아 보여주는 건 "글 목록" 위젯의 모양(폴라로이드·필름 등)으로 한다.
 */

export type PhotoFrame = "polaroid" | "film" | "tape" | "rounded" | "none";
export type PhotoAspect = "square" | "portrait" | "landscape" | "original";

export interface PhotoEntry {
  id: string;
  imagePath?: string;
  /** 파일 대신 링크로 붙인 경우. imagePath와 동시에 쓰지 않는다. */
  imageUrl?: string;
  /** 사진 아래 작은 글씨(날짜·한 줄 설명 등). 비워도 된다. */
  caption?: string;
}

export interface PhotoConfig extends WidgetChromeConfig {
  entries?: PhotoEntry[];
  frame?: PhotoFrame;
  aspect?: PhotoAspect;
  imageFit?: "cover" | "contain";
  /** 여러 장일 때: 나란히 놓기 / 한 장씩 넘기기. */
  layout?: "row" | "slide";
  /** 나란히일 때 사진 한 장 너비(위젯 폭의 %). 위젯 크기를 바꾸면 사진도 같이 커지고 작아진다. */
  tileWidthPercent?: number;
  /** 켜면 여러 장을 번갈아 살짝 기울여 놓는다. */
  tilt?: boolean;
}

export const ASPECT_OPTIONS: { id: PhotoAspect; label: string; ratio?: string }[] = [
  { id: "square", label: "정사각형", ratio: "1 / 1" },
  { id: "portrait", label: "세로", ratio: "3 / 4" },
  { id: "landscape", label: "가로", ratio: "4 / 3" },
  { id: "original", label: "원본 비율" },
];

function PhotoImage({
  src,
  aspect,
  fit,
  radius,
}: {
  src: string | null;
  aspect: PhotoAspect;
  fit: string;
  radius?: string;
}) {
  const ratio = ASPECT_OPTIONS.find((a) => a.id === aspect)?.ratio;
  return (
    <div
      className="w-full overflow-hidden"
      style={{ aspectRatio: ratio, backgroundColor: src ? undefined : "rgba(0,0,0,0.06)", borderRadius: radius }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="block w-full"
          style={ratio ? { height: "100%", objectFit: fit as CSSProperties["objectFit"] } : undefined}
        />
      ) : (
        <div style={{ aspectRatio: ratio ?? "1 / 1" }} />
      )}
    </div>
  );
}

/** 사진 한 장을 고른 틀로 감싼다. 캡션은 틀마다 어울리는 자리에. */
function FramedPhoto({ entry, config, rotate }: { entry: PhotoEntry; config: PhotoConfig; rotate: number }) {
  const frame = config.frame ?? "polaroid";
  const aspect = config.aspect ?? "square";
  const fit = config.imageFit ?? "cover";
  const src = entryImageSrc(entry);
  const caption = entry.caption?.trim();
  const tiltStyle: CSSProperties = rotate ? { transform: `rotate(${rotate}deg)` } : {};

  let body: ReactNode;
  if (frame === "polaroid") {
    body = (
      <div
        style={{
          padding: "7% 7% 0",
          paddingBottom: caption ? 6 : "18%",
          background: "#FFFFFF",
          border: "1px solid #E8E4DC",
          boxShadow: "1px 2px 0 rgba(26,26,24,0.08)",
        }}
      >
        <PhotoImage src={src} aspect={aspect} fit={fit} />
        {caption && (
          <div className="px-1 pb-2 pt-1.5 text-center text-[11px] leading-snug" style={{ color: "#8A847A" }}>
            {caption}
          </div>
        )}
      </div>
    );
  } else if (frame === "film") {
    // 위아래에 필름 구멍 줄무늬를 그려서 필름 한 칸처럼 보이게 한다.
    const holes =
      "repeating-linear-gradient(90deg, transparent 0 6px, rgba(255,255,255,0.55) 6px 11px, transparent 11px 17px)";
    body = (
      <div style={{ background: "#171614", padding: "12px 6px" }} className="relative">
        <div className="absolute inset-x-1 top-1 h-1.5" style={{ backgroundImage: holes }} />
        <PhotoImage src={src} aspect={aspect} fit={fit} />
        <div className="absolute inset-x-1 bottom-1 h-1.5" style={{ backgroundImage: holes }} />
        {caption && (
          <div className="pt-2 text-center text-[11px]" style={{ color: "#D8D2C6" }}>
            {caption}
          </div>
        )}
      </div>
    );
  } else if (frame === "tape") {
    body = (
      <div className="relative pt-3">
        <div
          className="absolute left-1/2 top-0 z-10 h-6 w-2/5 -translate-x-1/2 -rotate-3"
          style={{ background: "rgba(236, 222, 190, 0.78)", boxShadow: "0 1px 2px rgba(0,0,0,0.08)" }}
        />
        <div style={{ boxShadow: "0 3px 10px rgba(0,0,0,0.12)" }}>
          <PhotoImage src={src} aspect={aspect} fit={fit} />
        </div>
        {caption && (
          <div
            className="pt-2 text-center text-[12px]"
            style={{ color: "var(--pa-ink-muted)", fontFamily: "var(--font-hand)" }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  } else {
    const rounded = frame === "rounded";
    body = (
      <div>
        <div
          style={
            rounded ? { borderRadius: 18, overflow: "hidden", boxShadow: "0 6px 18px rgba(0,0,0,0.12)" } : undefined
          }
        >
          <PhotoImage src={src} aspect={aspect} fit={fit} />
        </div>
        {caption && (
          <div className="pt-2 text-center text-[12px]" style={{ color: "var(--pa-ink-muted)" }}>
            {caption}
          </div>
        )}
      </div>
    );
  }

  return <div style={tiltStyle}>{body}</div>;
}

export function PhotoRender({ config }: WidgetRenderProps<PhotoConfig>) {
  const entries = config.entries ?? [];
  const layout = config.layout ?? "row";
  const [index, setIndex] = useState(0);

  const wrapperClass = widgetCardClassName("relative h-full w-full overflow-hidden border p-2", config);
  if (entries.length === 0) {
    return (
      <div className={wrapperClass} style={widgetCardStyle(config)}>
        <WidgetPlaceholder text="사진을 추가하세요" />
      </div>
    );
  }

  if (layout === "slide" && entries.length > 1) {
    const current = Math.min(index, entries.length - 1);
    const go = (step: number) => setIndex((current + step + entries.length) % entries.length);
    const arrow =
      "absolute top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-sm shadow";
    return (
      <div className={wrapperClass} style={widgetCardStyle(config)}>
        <div className="mx-auto" style={{ width: `${config.tileWidthPercent ?? 100}%` }}>
          <FramedPhoto entry={entries[current]} config={config} rotate={0} />
        </div>
        <button
          type="button"
          aria-label="이전 사진"
          onClick={() => go(-1)}
          className={`${arrow} left-1`}
          style={{ background: "var(--pa-card, var(--pa-paper))", color: "var(--pa-ink)" }}
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="다음 사진"
          onClick={() => go(1)}
          className={`${arrow} right-1`}
          style={{ background: "var(--pa-card, var(--pa-paper))", color: "var(--pa-ink)" }}
        >
          ›
        </button>
        <div className="absolute inset-x-0 bottom-1 flex justify-center gap-1">
          {entries.map((e, i) => (
            <span
              key={e.id}
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: i === current ? "var(--pa-accent)" : "var(--pa-line)" }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={wrapperClass} style={widgetCardStyle(config)}>
      <div className="flex flex-wrap items-start justify-center gap-4">
        {entries.map((entry, i) => (
          <div key={entry.id} className="shrink-0" style={{ width: `${config.tileWidthPercent ?? 100}%` }}>
            <FramedPhoto entry={entry} config={config} rotate={config.tilt ? (i % 2 === 0 ? -2 : 1.5) : 0} />
          </div>
        ))}
      </div>
    </div>
  );
}
