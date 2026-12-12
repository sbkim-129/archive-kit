"use client";

import { useEffect, useState, type RefObject } from "react";
import type { BlockRect } from "@/lib/layout/sticker-position";

/** 캔버스 안 data-block-id 요소들의 위치를 잰다. 스티커 앵커 계산에 쓴다. */
export function useBlockRects(containerRef: RefObject<HTMLDivElement | null>, remeasureKey: number) {
  const [blockRects, setBlockRects] = useState<BlockRect[]>([]);
  const [canvasWidth, setCanvasWidth] = useState(0);

  useEffect(() => {
    function measure() {
      const canvas = containerRef.current;
      if (!canvas) return;
      const canvasBox = canvas.getBoundingClientRect();
      // 판 전체를 확대·축소해서 보여주는 페이지(다이어리·바탕화면·별자리 캔버스)에서는 화면에 보이는 크기가
      // 실제 배치 크기와 달라서, 배치 기준 폭(offsetWidth)으로 재고 화면 좌표는 배율로 나눠 되돌린다.
      const width = canvas.offsetWidth || canvasBox.width;
      const scale = canvasBox.width > 0 && width > 0 ? canvasBox.width / width : 1;
      setCanvasWidth(width);

      const nodes = canvas.querySelectorAll<HTMLElement>("[data-block-id]");
      const rects: BlockRect[] = [];
      nodes.forEach((node) => {
        const box = node.getBoundingClientRect();
        rects.push({
          blockId: node.dataset.blockId!,
          left: (box.left - canvasBox.left) / scale,
          top: (box.top - canvasBox.top) / scale,
          width: box.width / scale,
        });
      });
      setBlockRects(rects);
    }

    measure();
    const timeout = setTimeout(measure, 300); // 폰트·이미지 로드 후 다시 잰다
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("resize", measure);
    };
  }, [containerRef, remeasureKey]);

  return { blockRects, canvasWidth };
}
