import type { LayoutItem, StickerAnchor } from "@/lib/layout/types";

export interface BlockRect {
  blockId: string;
  left: number;
  top: number;
  width: number;
}

/** 캔버스 기준 절대 좌표를 계산한다. 블록 고정 대상이 사라졌으면 앞 블록 → 글 상단 순으로 대체. (DEV-SPEC 5장) */
export function resolveStickerPosition(
  anchor: StickerAnchor,
  blockRects: BlockRect[],
  canvasWidth: number,
): { left: number; top: number } {
  if (anchor.mode === "page") {
    return { left: (anchor.xPercent / 100) * canvasWidth, top: anchor.yPx };
  }

  const index = blockRects.findIndex((b) => b.blockId === anchor.blockId);
  if (index >= 0) {
    const rect = blockRects[index];
    return { left: rect.left + anchor.dx * rect.width, top: rect.top + anchor.dy };
  }

  // 대상 블록이 사라짐: 앞 블록으로, 그마저 없으면 글 상단으로.
  const fallback = blockRects[blockRects.length - 1];
  if (fallback) {
    return { left: fallback.left + anchor.dx * fallback.width, top: fallback.top + anchor.dy };
  }
  return { left: 0, top: 0 };
}

/** 페이지 고정 좌표 → xPercent는 캔버스 너비 대비. */
export function toPageAnchor(left: number, top: number, canvasWidth: number): StickerAnchor {
  return { mode: "page", xPercent: canvasWidth > 0 ? (left / canvasWidth) * 100 : 0, yPx: top };
}

/** 화면 좌표를 가장 가까운 블록에 고정한다(블록 고정으로 전환할 때 사용). */
export function toBlockAnchor(left: number, top: number, blockRects: BlockRect[]): StickerAnchor {
  if (blockRects.length === 0) return { mode: "page", xPercent: 0, yPx: top };

  let nearest = blockRects[0];
  let nearestDist = Math.abs(nearest.top - top);
  for (const rect of blockRects) {
    const dist = Math.abs(rect.top - top);
    if (dist < nearestDist) {
      nearest = rect;
      nearestDist = dist;
    }
  }

  return {
    mode: "block",
    blockId: nearest.blockId,
    dx: nearest.width > 0 ? (left - nearest.left) / nearest.width : 0,
    dy: top - nearest.top,
  };
}

/**
 * 아이템을 아래로 끌면 바닥이 따라 늘어난다(버튼 없음). (DEV-SPEC 5장)
 * 콘텐츠 흐름 높이보다 더 아래에 있는 아이템이 있으면, 그만큼 캔버스 최소 높이를 늘린다.
 */
export function computeMaxItemBottom(
  items: LayoutItem[],
  blockRects: BlockRect[],
  canvasWidth: number,
): number {
  let max = 0;
  for (const item of items) {
    const pos = resolveStickerPosition(item.anchor, blockRects, canvasWidth);
    max = Math.max(max, pos.top + item.size.h);
  }
  return max;
}
