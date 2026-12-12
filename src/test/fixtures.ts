import type { LayoutDocument, LayoutItem, StickerAnchor, WidgetItem } from "@/lib/layout/types";

/** 테스트용 위젯 하나. 필요한 값만 덮어쓴다. */
export function widget(id: string, extra: Partial<WidgetItem> = {}): WidgetItem {
  const anchor: StickerAnchor = { mode: "page", xPercent: 10, yPx: 100 };
  return {
    id,
    kind: "widget",
    widgetType: "textBox",
    anchor,
    size: { w: 200, h: 100 },
    rotation: 0,
    z: 1,
    config: {},
    ...extra,
  };
}

/** 테스트용 꾸미기 문서. */
export function doc(items: LayoutItem[], extra: Partial<LayoutDocument> = {}): LayoutDocument {
  return { theme: {}, items, blockSettings: {}, ...extra };
}
