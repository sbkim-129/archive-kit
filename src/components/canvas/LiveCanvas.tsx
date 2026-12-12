"use client";

import { useRef, useState, useEffect } from "react";
import type { LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { computeMaxItemBottom } from "@/lib/layout/sticker-position";
import { useBlockRects } from "./use-block-rects";
import { useIsMobile } from "./use-is-mobile";
import { ItemsLayer } from "./ItemsLayer";
import { MobileGrid } from "./MobileGrid";

interface LiveCanvasProps {
  items: LayoutItem[];
  /** 홈·페어는 콘텐츠 전부가 items로 들어가서 children이 필요 없다. */
  children?: React.ReactNode;
  /**
   * "freeform": 데스크톱·모바일 모두 절대좌표, 모바일에선 mobile.hide만 뺀다 (글 상세).
   * "auto-grid-on-mobile": 데스크톱은 절대좌표, 모바일은 2칸 그리드로 전환 (홈·페어). (DEV-SPEC 7장)
   */
  layout?: "freeform" | "auto-grid-on-mobile";
  /** 위젯이 참고할 페어·글 데이터. 위젯이 없는 페이지라면 생략해도 된다. */
  widgetData?: WidgetDataContext;
  /** 스킨 코드가 겨냥할 이름표(예: 글 본문 "pa-post-body"). */
  className?: string;
}

const EMPTY_WIDGET_DATA: WidgetDataContext = { pairs: [], posts: [], admin: false };

/** 읽는 면에서 저장된 스티커·위젯을 보여준다. 캔버스는 아이템이 아래로 갈수록 자동으로 늘어난다. */
export function LiveCanvas({
  items,
  children,
  layout = "freeform",
  widgetData = EMPTY_WIDGET_DATA,
  className,
}: LiveCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [remeasureKey, setRemeasureKey] = useState(0);
  const { blockRects, canvasWidth } = useBlockRects(containerRef, remeasureKey + items.length);
  const isMobile = useIsMobile();
  // "페이지 고정" 아이템은 블록 위치가 필요 없다. "블록 고정" 아이템이 하나라도 있을 때만
  // 첫 측정이 끝날 때까지 기다린다(안 그러면 홈·페어처럼 블록이 없는 페이지가 계속 숨어 있는다).
  const needsBlockRects = items.some((it) => it.anchor.mode === "block");
  const ready = !needsBlockRects || blockRects.length > 0;

  useEffect(() => {
    // 폰트 로딩 등으로 콘텐츠 높이가 늦게 확정될 때 한 번 더 잰다.
    const t = setTimeout(() => setRemeasureKey((k) => k + 1), 600);
    return () => clearTimeout(t);
  }, []);

  const useGrid = layout === "auto-grid-on-mobile" && isMobile;
  const extraBottom = useGrid ? 0 : computeMaxItemBottom(items, blockRects, canvasWidth);

  return (
    <div
      ref={containerRef}
      className={className ? `relative ${className}` : "relative"}
      style={extraBottom > 0 ? { minHeight: extraBottom + 40 } : undefined}
    >
      {children}
      {useGrid ? (
        <MobileGrid items={items} widgetData={widgetData} />
      ) : (
        <ItemsLayer
          items={items}
          blockRects={blockRects}
          canvasWidth={canvasWidth}
          hideMobileOnly={isMobile}
          ready={ready}
          widgetData={widgetData}
        />
      )}
    </div>
  );
}
