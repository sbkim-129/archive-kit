import type { LayoutDocument, LayoutItem, StickerItem, WidgetItem, WidgetType } from "@/lib/layout/types";
import { WIDGET_CATALOG } from "@/lib/widgets/catalog";

export function addSticker(doc: LayoutDocument, assetId: string): LayoutDocument {
  const maxZ = doc.items.reduce((m, it) => Math.max(m, it.z), 0);
  const sticker: StickerItem = {
    id: crypto.randomUUID(),
    kind: "sticker",
    assetId,
    anchor: { mode: "page", xPercent: 40, yPx: 40 },
    size: { w: 96, h: 96 },
    rotation: 0,
    z: maxZ + 1,
  };
  return { ...doc, items: [...doc.items, sticker] };
}

export function addWidget(doc: LayoutDocument, widgetType: WidgetType): LayoutDocument {
  const def = WIDGET_CATALOG[widgetType];
  const maxZ = doc.items.reduce((m, it) => Math.max(m, it.z), 0);
  const widget: WidgetItem = {
    id: crypto.randomUUID(),
    kind: "widget",
    widgetType,
    anchor: { mode: "page", xPercent: 30, yPx: 40 },
    size: def.defaultSize,
    rotation: 0,
    z: maxZ + 1,
    config: { ...def.defaultConfig },
  };
  return { ...doc, items: [...doc.items, widget] };
}

/** patch는 스티커·위젯 필드를 섞어서 받는다(둘 다 옵션). 실제로 어떤 걸 넣을지는 호출하는 쪽이 item.kind로 가려서 정한다. */
export function updateItem(
  doc: LayoutDocument,
  id: string,
  patch: Partial<StickerItem> & Partial<WidgetItem>,
): LayoutDocument {
  return { ...doc, items: doc.items.map((it) => (it.id === id ? ({ ...it, ...patch } as LayoutItem) : it)) };
}

export function removeItem(doc: LayoutDocument, id: string): LayoutDocument {
  return { ...doc, items: doc.items.filter((it) => it.id !== id) };
}

export function bringToFront(doc: LayoutDocument, id: string): LayoutDocument {
  const maxZ = doc.items.reduce((m, it) => Math.max(m, it.z), 0);
  return updateItem(doc, id, { z: maxZ + 1 });
}

export function itemsByZDesc(doc: LayoutDocument): LayoutItem[] {
  return [...doc.items].sort((a, b) => b.z - a.z);
}

/** 레이어 목록(z 높은 순)에서 한 칸 위/아래로 옮긴다. z값을 서로 맞바꾼다. */
export function moveLayer(doc: LayoutDocument, id: string, direction: "up" | "down"): LayoutDocument {
  const sorted = itemsByZDesc(doc);
  const idx = sorted.findIndex((it) => it.id === id);
  if (idx === -1) return doc;
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return doc;
  const current = sorted[idx];
  const swapWith = sorted[swapIdx];
  return {
    ...doc,
    items: doc.items.map((it) => {
      if (it.id === current.id) return { ...it, z: swapWith.z };
      if (it.id === swapWith.id) return { ...it, z: current.z };
      return it;
    }),
  };
}
