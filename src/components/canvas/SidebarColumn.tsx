import type { CSSProperties, ReactNode } from "react";
import type { LayoutItem, SidebarSetting, SlotAlign } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { ItemVisual, itemClassName, itemDataAttrs } from "./ItemVisual";

const ALIGN: Record<SlotAlign, string> = { start: "flex-start", center: "center", end: "flex-end" };

/**
 * 칸 모양에 따른 크기:
 * - list: 고정 영역 줄 — 폭은 칸에 꽉, 높이는 아이템 높이(size.h).
 * - grow: 지면 칸 — 줄 높이에 맞춰 늘어나고, 아이템 높이는 최소 높이.
 * - full: 다이어리 면·바탕화면 아이콘 칸 — 칸이 정한 크기를 꽉 채운다.
 * - fixed: 별자리 그룹 — style로 받은 크기 그대로(크기 맞춤 안 씀).
 */
export type SlotSizing = "list" | "grow" | "full" | "fixed";

function cellSize(sizing: SlotSizing, item: LayoutItem): CSSProperties {
  if (sizing === "grow") return { flex: "1 1 auto", minHeight: item.size.h };
  if (sizing === "full") return { minHeight: 0, height: "100%" };
  if (sizing === "fixed") return {};
  return { height: item.size.h };
}

/**
 * 칸 하나에 든 아이템. 회전은 하지 않는다. 크기 맞춤(item.slotFit)이 "원래 크기"면 바깥 칸 안에 위젯 크기 그대로 두고
 * 정렬한다(칸보다 크면 칸에 맞춰 줄어든다). 그때 이름표(pa-slot·pa-widget)는 안쪽 위젯 상자에 붙는다.
 */
export function SlotItem({
  item,
  widgetData,
  className = "",
  style,
  children,
  onConfigChange,
  inert = false,
  onMouseDown,
  onPointerDown,
  attrs,
  sizing = "list",
}: {
  item: LayoutItem;
  widgetData: WidgetDataContext;
  className?: string;
  /** 위젯 상자에 줄 모양(테두리·그림자 등). 크기는 sizing이 정한다(fixed면 여기서 크기를 준다). */
  style?: CSSProperties;
  /** 편집 화면에서 칸 위에 띄울 도구 등. */
  children?: ReactNode;
  onConfigChange?: (patch: Record<string, unknown>) => void;
  /** 편집 화면: 위젯 안 링크·버튼이 눌리지 않게 막는다(캔버스와 같은 방식 — 인라인 편집 글자만 뚫린다). */
  inert?: boolean;
  onMouseDown?: (e: React.MouseEvent) => void;
  /** 편집 화면: 끌어서 옮기기 시작. */
  onPointerDown?: (e: React.PointerEvent) => void;
  /** 편집 화면: 끌어다 놓을 칸 표시(data-drop-*). */
  attrs?: Record<string, string>;
  sizing?: SlotSizing;
}) {
  const visual =
    item.kind === "sticker" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.assetId} alt="" className="h-full w-full object-contain" draggable={false} />
    ) : (
      <ItemVisual item={item} widgetData={widgetData} onConfigChange={onConfigChange} />
    );
  const body = inert ? <div className="pointer-events-none h-full w-full">{visual}</div> : visual;
  const natural = item.slotFit?.mode === "natural" && sizing !== "fixed";

  if (!natural) {
    return (
      <div
        className={`pa-slot relative w-full shrink-0 ${itemClassName(item)} ${className}`}
        {...itemDataAttrs(item)}
        {...attrs}
        style={{ ...cellSize(sizing, item), ...style }}
        onMouseDown={onMouseDown}
        onPointerDown={onPointerDown}
      >
        {body}
        {children}
      </div>
    );
  }

  const fit = item.slotFit!;
  return (
    <div
      className={`pa-slot-cell flex w-full shrink-0 ${className}`}
      {...attrs}
      style={{
        ...cellSize(sizing, item),
        justifyContent: ALIGN[fit.x ?? "center"],
        alignItems: ALIGN[fit.y ?? "center"],
      }}
      onMouseDown={onMouseDown}
      onPointerDown={onPointerDown}
    >
      <div
        className={`pa-slot relative shrink-0 ${itemClassName(item)}`}
        {...itemDataAttrs(item)}
        style={{ width: item.size.w, height: item.size.h, maxWidth: "100%", maxHeight: "100%", ...style }}
      >
        {body}
        {children}
      </div>
    </div>
  );
}

/**
 * 방문자 화면의 2단 고정 영역. 스크롤해도 화면 위쪽에 붙어 따라오고, 길면 그 안에서만 스크롤된다.
 * 휴대폰에서는 이 줄 대신 2칸 그리드 맨 위에 쌓인다(TabbedCanvas).
 */
export function SidebarColumn({
  sidebar,
  items,
  widgetData,
}: {
  sidebar: SidebarSetting;
  items: LayoutItem[];
  widgetData: WidgetDataContext;
}) {
  return (
    <aside
      className="pa-sidebar no-scrollbar sticky flex shrink-0 flex-col gap-4 overflow-y-auto"
      data-side={sidebar.side}
      style={{ width: sidebar.width, top: 64, maxHeight: "calc(100vh - 80px)" }}
    >
      {items.map((item) => (
        <SlotItem key={item.id} item={item} widgetData={widgetData} />
      ))}
    </aside>
  );
}
