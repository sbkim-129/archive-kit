"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { buildSandboxedHtmlDoc } from "@/lib/render/html-sandbox";

export interface CodeConfig {
  html: string;
  /**
   * 켜면 HTML을 기준 크기(baseWidth×baseHeight)로 그린 뒤, 위젯 크기에 맞춰 그림처럼 통째로 확대·축소한다.
   * 끄면(기본) 위젯 크기 안에서 HTML이 원래대로 흘러간다.
   */
  scaleToFit?: boolean;
  baseWidth?: number;
  baseHeight?: number;
}

/** HTML 안의 그림자가 위젯 칸 밖으로 번져도 잘리지 않게 사방으로 더 그려 주는 여유(px). */
const SHADOW_BLEED = 32;

/** 비율 맞춤이 켜져 있고 기준 크기가 정해졌을 때만 그 기준 크기를 돌려준다. */
export function codeBaseSize(config: Partial<CodeConfig> | undefined): { w: number; h: number } | null {
  if (!config?.scaleToFit || !config.baseWidth || !config.baseHeight) return null;
  return { w: config.baseWidth, h: config.baseHeight };
}

/** 정적 HTML을 붙여넣어 그대로 그리는 위젯. 글 본문 HTML 블록과 같은 방식으로 완전 격리한다. (DEV-SPEC 4장) */
export function CodeRender({ config }: WidgetRenderProps<CodeConfig>) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const base = codeBaseSize(config);
  const scaling = base !== null;

  // 비율 맞춤일 때만 위젯 칸 크기를 잰다(모바일 2칸 그리드처럼 저장된 크기와 실제 칸이 다를 때도 맞추려고).
  useEffect(() => {
    const el = boxRef.current;
    if (!scaling || !el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox((prev) => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [scaling]);

  if (!config.html) return null;
  const srcDoc = buildSandboxedHtmlDoc(config.html, { allowRemoteImages: true, bleed: SHADOW_BLEED });
  // iframe을 위젯 칸보다 사방으로 SHADOW_BLEED만큼 크게 그린다(내용은 문서 여백 덕분에 원래 자리).
  // 늘어난 둘레는 투명하고, 옆 위젯을 누를 수 있게 클릭은 통과시킨다(HTML 소품은 눌러서 쓰는 게 아니라 보여주는 용도).
  const frameStyle: CSSProperties = { border: "none", display: "block", position: "absolute", pointerEvents: "none" };

  if (!base) {
    return (
      <div className="relative h-full w-full">
        <iframe
          sandbox=""
          srcDoc={srcDoc}
          title="삽입된 HTML"
          style={{
            ...frameStyle,
            left: -SHADOW_BLEED,
            top: -SHADOW_BLEED,
            width: `calc(100% + ${SHADOW_BLEED * 2}px)`,
            height: `calc(100% + ${SHADOW_BLEED * 2}px)`,
          }}
        />
      </div>
    );
  }

  // 칸 안에 통째로 들어가게(가로·세로 중 더 작은 비율로) 줄이거나 키우고, 남는 쪽은 가운데로.
  const scale = box ? Math.min(box.w / base.w, box.h / base.h) : 1;
  const offsetX = box ? (box.w - base.w * scale) / 2 : 0;
  const offsetY = box ? (box.h - base.h * scale) / 2 : 0;
  return (
    <div ref={boxRef} className="relative h-full w-full">
      <iframe
        sandbox=""
        srcDoc={srcDoc}
        title="삽입된 HTML"
        style={{
          ...frameStyle,
          left: offsetX - SHADOW_BLEED * scale,
          top: offsetY - SHADOW_BLEED * scale,
          width: base.w + SHADOW_BLEED * 2,
          height: base.h + SHADOW_BLEED * 2,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
          visibility: box ? "visible" : "hidden",
        }}
      />
    </div>
  );
}
