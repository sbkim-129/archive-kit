import type { LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { WIDGET_RENDERERS } from "@/components/widgets/renderers";
import { ItemErrorBoundary } from "./ItemErrorBoundary";

/**
 * 읽는 면에서 아이템을 감싸는 칸에 붙이는 이름표 — 스킨 코드(CSS)가 ".pa-widget[data-widget=note]"처럼 겨냥한다.
 * 편집 화면에는 스킨을 안 붙이므로 읽는 면(ItemsLayer·MobileGrid)에서만 쓴다.
 */
export function itemClassName(item: LayoutItem): string {
  return item.kind === "sticker" ? "pa-item pa-sticker" : "pa-item pa-widget";
}

export function itemDataAttrs(item: LayoutItem): Record<string, string> {
  return item.kind === "widget"
    ? { "data-widget": item.widgetType, "data-item-id": item.id }
    : { "data-item-id": item.id };
}

/** 아이템 하나(스티커 이미지 또는 위젯)를 그린다. 위치·크기는 부모가 잡고, 여기선 내용만 그린다. */
export function ItemVisual({
  item,
  widgetData,
  onConfigChange,
}: {
  item: LayoutItem;
  widgetData: WidgetDataContext;
  /** 편집 화면에서만 내려온다 — 위젯이 자기 제목 같은 텍스트를 인라인 편집할 수 있게 한다. */
  onConfigChange?: (patch: Record<string, unknown>) => void;
}) {
  if (item.kind === "sticker") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.assetId} alt="" className="h-full w-full object-contain" draggable={false} />;
  }
  // 등록부에 없는 타입(지워진 옛 위젯 등)은 그리지 않는다.
  const Render = WIDGET_RENDERERS[item.widgetType];
  if (!Render) return null;
  return (
    <ItemErrorBoundary label={item.widgetType}>
      <Render config={item.config} data={widgetData} onConfigChange={onConfigChange} />
    </ItemErrorBoundary>
  );
}
