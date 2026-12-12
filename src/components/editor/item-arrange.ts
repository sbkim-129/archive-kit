"use client";

import { useCallback } from "react";
import type { LayoutDocument, LayoutItem, StickerAnchor } from "@/lib/layout/types";
import { resolveStickerPosition, toBlockAnchor, toPageAnchor, type BlockRect } from "@/lib/layout/sticker-position";

/**
 * 편집 화면의 정렬·크기 입력.
 * - 페이지에 맞추기: 고른 것(여러 개면 한 묶음으로)을 캔버스 왼쪽 끝·가운데·오른쪽 끝으로 옮긴다.
 * - 서로 맞추기(두 개 이상): 고른 것들의 왼쪽·가운데·오른쪽(또는 위·가운데·아래)을 한 줄에 맞춘다.
 * - 크기: 너비·높이를 px로 직접 적거나, 너비를 캔버스 폭의 %로 적으면 px로 계산해 넣는다.
 * 자리는 원래 고정 방식(블록 고정/페이지 고정)을 유지한 채로 바꾼다.
 */

export type HorizontalEdge = "left" | "hcenter" | "right";
export type AlignEdge = HorizontalEdge | "top" | "vcenter" | "bottom";

/** 너무 작게 줄여서 잡을 수 없게 되는 걸 막는 최소 크기(px). */
export const MIN_ITEM_SIZE = 20;

interface Box {
  left: number;
  top: number;
  w: number;
  h: number;
}

function boxOf(item: LayoutItem, rects: BlockRect[], canvasWidth: number): Box {
  const pos = resolveStickerPosition(item.anchor, rects, canvasWidth);
  return { left: pos.left, top: pos.top, w: item.size.w, h: item.size.h };
}

function anchorAt(item: LayoutItem, left: number, top: number, rects: BlockRect[], canvasWidth: number): StickerAnchor {
  const l = Math.round(left);
  const t = Math.round(top);
  return item.anchor.mode === "block" ? toBlockAnchor(l, t, rects) : toPageAnchor(l, t, canvasWidth);
}

function moveItems(doc: LayoutDocument, moves: Map<string, StickerAnchor>): LayoutDocument {
  if (moves.size === 0) return doc;
  return { ...doc, items: doc.items.map((it) => (moves.has(it.id) ? { ...it, anchor: moves.get(it.id)! } : it)) };
}

function pick(doc: LayoutDocument, ids: string[]): LayoutItem[] {
  return ids.map((id) => doc.items.find((it) => it.id === id)).filter((it): it is LayoutItem => Boolean(it));
}

/** 고른 것들을 한 묶음으로 보고, 그 묶음을 캔버스 왼쪽 끝·가운데·오른쪽 끝으로 옮긴다(서로 간격은 그대로). */
export function alignToPage(
  doc: LayoutDocument,
  ids: string[],
  edge: HorizontalEdge,
  rects: BlockRect[],
  canvasWidth: number,
): LayoutDocument {
  const items = pick(doc, ids);
  if (items.length === 0 || canvasWidth <= 0) return doc;
  const boxes = items.map((item) => boxOf(item, rects, canvasWidth));
  const minLeft = Math.min(...boxes.map((b) => b.left));
  const maxRight = Math.max(...boxes.map((b) => b.left + b.w));
  const groupWidth = maxRight - minLeft;
  const targetLeft = edge === "left" ? 0 : edge === "right" ? canvasWidth - groupWidth : (canvasWidth - groupWidth) / 2;
  const shift = targetLeft - minLeft;
  const moves = new Map(
    items.map((item, i) => [item.id, anchorAt(item, boxes[i].left + shift, boxes[i].top, rects, canvasWidth)]),
  );
  return moveItems(doc, moves);
}

/** 고른 것들(두 개 이상)의 한쪽 끝이나 가운데를 한 줄에 맞춘다. 기준은 고른 것들 전체를 감싸는 범위. */
export function alignToEachOther(
  doc: LayoutDocument,
  ids: string[],
  edge: AlignEdge,
  rects: BlockRect[],
  canvasWidth: number,
): LayoutDocument {
  const items = pick(doc, ids);
  if (items.length < 2) return doc;
  const boxes = items.map((item) => boxOf(item, rects, canvasWidth));
  const minLeft = Math.min(...boxes.map((b) => b.left));
  const maxRight = Math.max(...boxes.map((b) => b.left + b.w));
  const minTop = Math.min(...boxes.map((b) => b.top));
  const maxBottom = Math.max(...boxes.map((b) => b.top + b.h));

  const moves = new Map(
    items.map((item, i) => {
      const b = boxes[i];
      let { left, top } = b;
      if (edge === "left") left = minLeft;
      if (edge === "right") left = maxRight - b.w;
      if (edge === "hcenter") left = (minLeft + maxRight) / 2 - b.w / 2;
      if (edge === "top") top = minTop;
      if (edge === "bottom") top = maxBottom - b.h;
      if (edge === "vcenter") top = (minTop + maxBottom) / 2 - b.h / 2;
      return [item.id, anchorAt(item, left, top, rects, canvasWidth)] as const;
    }),
  );
  return moveItems(doc, moves);
}

export function setItemSize(doc: LayoutDocument, id: string, size: { w: number; h: number }): LayoutDocument {
  const w = Math.max(MIN_ITEM_SIZE, Math.round(size.w));
  const h = Math.max(MIN_ITEM_SIZE, Math.round(size.h));
  return { ...doc, items: doc.items.map((it) => (it.id === id ? { ...it, size: { w, h } } : it)) };
}

/** 세 편집 화면(홈·페어·글)이 함께 쓰는 정렬·크기 조작. apply는 새 문서를 되돌리기 기록에 넣으면 된다. */
export function useItemArrange({
  doc,
  selectedIds,
  blockRects,
  canvasWidth,
  apply,
}: {
  doc: LayoutDocument;
  selectedIds: string[];
  blockRects: BlockRect[];
  canvasWidth: number;
  apply: (next: LayoutDocument) => void;
}) {
  const toPage = useCallback(
    (edge: HorizontalEdge) => apply(alignToPage(doc, selectedIds, edge, blockRects, canvasWidth)),
    [apply, blockRects, canvasWidth, doc, selectedIds],
  );
  const toEachOther = useCallback(
    (edge: AlignEdge) => apply(alignToEachOther(doc, selectedIds, edge, blockRects, canvasWidth)),
    [apply, blockRects, canvasWidth, doc, selectedIds],
  );
  const setSize = useCallback(
    (id: string, size: { w: number; h: number }) => apply(setItemSize(doc, id, size)),
    [apply, doc],
  );
  return { alignToPage: toPage, alignToEachOther: toEachOther, setSize, canvasWidth };
}

export type ItemArrange = ReturnType<typeof useItemArrange>;
