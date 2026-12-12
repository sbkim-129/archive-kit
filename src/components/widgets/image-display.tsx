"use client";

import { type CSSProperties } from "react";
import { fileUrl } from "@/config/paths";

export type ImagePosition =
  | "center"
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface ImageDisplayConfig {
  /** true면 이미지가 있어도 숨긴다. */
  imageHidden?: boolean;
  /** cover: 칸을 꽉 채우고 넘치는 부분은 잘림. contain: 안 잘리게 전체를 보여줌. */
  imageFit?: "cover" | "contain";
  /** 이미지가 차지할 가로세로 비율. auto는 위젯 칸 크기 그대로. */
  imageAspect?: "auto" | "square" | "wide" | "tall";
  /** cover로 잘릴 때 어느 부분을 남길지. 비우면 가운데. */
  imagePosition?: ImagePosition;
  /** 이미지 색감 꾸미기 효과. 비우면 원본 그대로. */
  imageFilter?: "none" | "grayscale" | "sepia" | "soft" | "vintage";
  /** 이미지 테두리 꾸미기. "polaroid"는 흰 여백 + 아래쪽을 두껍게 준 즉석사진 느낌. */
  imageFrame?: "none" | "polaroid";
}

const OBJECT_POSITION: Record<ImagePosition, string> = {
  center: "50% 50%",
  top: "50% 0%",
  bottom: "50% 100%",
  left: "0% 50%",
  right: "100% 50%",
  "top-left": "0% 0%",
  "top-right": "100% 0%",
  "bottom-left": "0% 100%",
  "bottom-right": "100% 100%",
};

const ASPECT_RATIO: Record<NonNullable<ImageDisplayConfig["imageAspect"]>, string | undefined> = {
  auto: undefined,
  square: "1 / 1",
  wide: "16 / 9",
  tall: "3 / 4",
};

const IMAGE_FILTER_CSS: Record<NonNullable<ImageDisplayConfig["imageFilter"]>, string | undefined> = {
  none: undefined,
  grayscale: "grayscale(1)",
  sepia: "sepia(0.6)",
  soft: "saturate(0.85) brightness(1.05) contrast(0.95)",
  vintage: "sepia(0.35) saturate(1.2) contrast(1.05) brightness(0.98)",
};

/** ImageDisplayConfig 설정대로 이미지를 그린다. path가 없거나 숨김이면 아무것도 안 그린다. */
export function CoverImg({
  path,
  config,
  defaultHidden = false,
  className,
  style,
}: {
  path: string | null;
  config: ImageDisplayConfig & { imageUrl?: string };
  /** 기존에 저장된 위젯(이 설정이 없던 시절)에서 기본으로 보이게 할지 숨길지. */
  defaultHidden?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const src = path ? fileUrl(path) : (config.imageUrl ?? null);
  if (!src || (config.imageHidden ?? defaultHidden)) return null;
  const aspect = ASPECT_RATIO[config.imageAspect ?? "auto"];
  const isPolaroid = config.imageFrame === "polaroid";
  return (
    <div
      className={className}
      style={{
        ...style,
        overflow: "hidden",
        ...(isPolaroid
          ? { backgroundColor: "#fff", padding: "6px 6px 22px", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }
          : undefined),
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        style={{
          display: "block",
          width: "100%",
          height: aspect ? "auto" : "100%",
          aspectRatio: aspect,
          objectFit: config.imageFit ?? "cover",
          objectPosition: OBJECT_POSITION[config.imagePosition ?? "center"],
          filter: IMAGE_FILTER_CSS[config.imageFilter ?? "none"],
        }}
      />
    </div>
  );
}

export interface WidgetImageConfig extends ImageDisplayConfig {
  /** 순수 꾸미기용 위젯(글상자·메모·오늘의 한마디 등)이 직접 올린 이미지의 저장 경로(fileUrl()로 주소가 되는 assets/... 경로). */
  imagePath?: string;
  /** 파일을 올리는 대신 외부 이미지 링크를 바로 쓸 때. imagePath와 동시에 쓰지 않는다. */
  imageUrl?: string;
}

export interface ImageEntryLike {
  imagePath?: string;
  imageUrl?: string;
}

/** entry.imagePath/imageUrl에서 실제로 쓸 이미지 주소를 뽑는다. 없으면 null. */
export function entryImageSrc(entry: ImageEntryLike): string | null {
  return entry.imagePath ? fileUrl(entry.imagePath) : (entry.imageUrl ?? null);
}
