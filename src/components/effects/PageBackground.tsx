import type { CSSProperties } from "react";
import type { BackgroundSetting } from "@/lib/layout/types";
import { fileUrl } from "@/config/paths";

const MOTION_SECONDS = { slow: 40, normal: 18 } as const;

/** 그라디언트 기본 색(안 고른 자리). */
export const DEFAULT_GRADIENT_COLORS = ["#fbe3ec", "#e3ecfb", "#f6f1dc"];

/** 이 배경 설정이 실제로 뭔가를 그리는지. */
export function hasPageBackground(setting: BackgroundSetting | undefined): setting is BackgroundSetting {
  if (!setting) return false;
  if (setting.kind === "image") return Boolean(setting.imagePath);
  return setting.kind === "gradient";
}

/**
 * 페이지 배경 층. 감싸는 요소(.content-surface — isolation으로 쌓임 맥락을 만든다) 안에서 z-index:-1로
 * 바탕색·질감 바로 위, 글·위젯 아래에 깔린다. CSS만 쓰고(자바스크립트 없음), "동작 줄이기"를 켠 기기에서는
 * 움직임이 멈춘다(globals.css).
 *
 * fixed: 읽는 면은 화면에 고정(글이 그 위로 스크롤), 편집 캔버스·미리보기는 그 상자 안에만(absolute).
 */
export function PageBackground({ setting, fixed = true }: { setting?: BackgroundSetting; fixed?: boolean }) {
  if (!hasPageBackground(setting)) return null;
  const motion = setting.motion ?? "off";
  const duration = motion === "off" ? undefined : `${MOTION_SECONDS[motion]}s`;

  const wrapper: CSSProperties = {
    position: fixed ? "fixed" : "absolute",
    inset: 0,
    zIndex: -1,
    overflow: "hidden",
    pointerEvents: "none",
    borderRadius: "inherit",
  };

  if (setting.kind === "gradient") {
    const colors = [0, 1, 2]
      .map((i) => setting.colors?.[i] ?? (i < 2 ? DEFAULT_GRADIENT_COLORS[i] : undefined))
      .filter((c): c is string => Boolean(c));
    return (
      <div
        aria-hidden
        className={duration ? "pa-background pa-bg-flow" : "pa-background"}
        style={{
          ...wrapper,
          backgroundImage: `linear-gradient(${setting.angle ?? 135}deg, ${colors.join(", ")})`,
          // 움직일 때는 그라디언트를 크게 깔고 위치를 천천히 옮긴다.
          backgroundSize: duration ? "300% 300%" : "100% 100%",
          animationDuration: duration,
        }}
      />
    );
  }

  const blur = Math.max(0, Math.min(30, setting.blur ?? 0));
  const tone = Math.max(-80, Math.min(80, setting.tone ?? 0));
  const fit = setting.fit ?? "cover";
  return (
    <div aria-hidden className="pa-background" style={wrapper}>
      <div
        className={duration ? "pa-bg-drift" : undefined}
        style={{
          position: "absolute",
          // 흐리게 하면 가장자리가 비쳐 보여서, 흐림만큼 바깥으로 넉넉히 키운다.
          inset: blur > 0 ? -blur * 2 : 0,
          backgroundImage: `url("${fileUrl((setting.imagePath ?? "").replace(/["\\]/g, ""))}")`,
          backgroundSize: fit === "tile" ? "auto" : fit,
          backgroundRepeat: fit === "tile" ? "repeat" : "no-repeat",
          backgroundPosition: "center",
          filter: blur > 0 ? `blur(${blur}px)` : undefined,
          animationDuration: duration,
        }}
      />
      {tone !== 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: tone > 0 ? `rgba(0,0,0,${tone / 100})` : `rgba(255,255,255,${-tone / 100})`,
          }}
        />
      )}
    </div>
  );
}
