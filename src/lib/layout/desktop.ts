import type { DesktopAspect, DesktopSetting, PageLayout } from "./types";

/**
 * 한 화면 바탕화면(docs/features/page-types.md). 판 크기·아이콘 칸 자리를 방문자 화면과 편집 화면이 같이 쓴다.
 * 판은 폭 1040 기준 좌표로 배치하고, 방문자 화면에서 화면에 맞춰 통째로 확대·축소한다.
 */

export const DESKTOP_WIDTH = 1040;
export const DESKTOP_DEFAULT: Required<Omit<DesktopSetting, "title" | "cells">> &
  Pick<DesktopSetting, "title" | "cells"> = {
  aspect: "16:10",
  frame: "window",
  dock: "none",
};
export const DESKTOP_ASPECTS: { id: DesktopAspect; label: string; height: number }[] = [
  { id: "16:9", label: "16:9 (와이드)", height: 585 },
  { id: "16:10", label: "16:10", height: 650 },
  { id: "4:3", label: "4:3", height: 780 },
];
/** 창 테두리 제목 줄 높이(px). */
export const DESKTOP_TITLEBAR = 32;
/** 크게 띄울 때 최대 배율. */
export const DESKTOP_MAX_SCALE = 1.6;

export function desktopHeight(aspect: DesktopAspect | undefined): number {
  return (DESKTOP_ASPECTS.find((a) => a.id === aspect) ?? DESKTOP_ASPECTS[1]).height;
}

/** 한 화면 바탕화면 타입이면 그 설정(기본값 채움), 아니면 null. */
export function activeDesktop(layout: PageLayout | undefined): typeof DESKTOP_DEFAULT | null {
  return layout?.type === "desktop" ? { ...DESKTOP_DEFAULT, ...layout.desktop } : null;
}

export interface DesktopCell {
  id: string;
  label: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

/** 직접 그린 칸 크기 범위(px). */
export const DESKTOP_CELL_MIN = 40;
export const DESKTOP_CELLS_MAX = 24;

/** 칸을 놓을 수 있는 맨 위(창 테두리면 제목 줄 아래). */
export function desktopTopInset(setting: DesktopSetting): number {
  return setting.frame === "window" ? DESKTOP_TITLEBAR : 0;
}

/** 직접 그린 칸을 판 안으로 맞춘다(저장된 값이 이상해도 판 밖으로 나가지 않게). */
function customCells(setting: DesktopSetting, height: number): DesktopCell[] {
  return (setting.cells ?? [])
    .filter((c) => c && /^[A-Za-z0-9]{1,12}$/.test(c.id) && [c.left, c.top, c.width, c.height].every(Number.isFinite))
    .slice(0, DESKTOP_CELLS_MAX)
    .map((c) => {
      const width = Math.min(DESKTOP_WIDTH, Math.max(DESKTOP_CELL_MIN, c.width));
      const h = Math.min(height, Math.max(DESKTOP_CELL_MIN, c.height));
      return {
        id: c.id,
        label: c.label || `칸 ${c.id.replace(/^\D+/, "")}`,
        left: Math.min(DESKTOP_WIDTH - width, Math.max(0, c.left)),
        top: Math.min(height - h, Math.max(desktopTopInset(setting), c.top)),
        width,
        height: h,
      };
    });
}

/** 아이콘 칸 자리(판 좌표, px). 왼쪽 세로 줄은 4칸, 아래 독은 6칸, 직접 그리기는 그린 대로. */
export function desktopCells(setting: DesktopSetting): DesktopCell[] {
  const height = desktopHeight(setting.aspect);
  if (setting.dock === "custom") return customCells(setting, height);
  const top = setting.frame === "window" ? DESKTOP_TITLEBAR + 24 : 24;
  if (setting.dock === "left") {
    const size = 100;
    const gap = 16;
    return Array.from({ length: 4 }, (_, i) => ({
      id: `D${i + 1}`,
      label: `아이콘 칸 ${i + 1}`,
      left: 24,
      top: top + i * (size + gap),
      width: size,
      height: size,
    }));
  }
  if (setting.dock === "bottom") {
    const w = 120;
    const h = 88;
    const gap = 12;
    const total = 6 * w + 5 * gap;
    return Array.from({ length: 6 }, (_, i) => ({
      id: `D${i + 1}`,
      label: `독 칸 ${i + 1}`,
      left: (DESKTOP_WIDTH - total) / 2 + i * (w + gap),
      top: height - h - 22,
      width: w,
      height: h,
    }));
  }
  return [];
}
