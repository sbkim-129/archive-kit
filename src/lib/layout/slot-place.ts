import type { LayoutDocument, LayoutItem, StickerAnchor } from "./types";
import { MAIN_TAB_ID, tabItems } from "./page-tabs";
import { isGroupSlot } from "./constellation";
import { activeSlotIds, pageSlots, SIDEBAR_SLOT, slotLabel } from "./page-layout";

/**
 * 칸 넣기·옮기기·꺼내기를 한곳에서(편집 화면 끌어다 놓기·버튼·오른쪽 패널 공통, docs/features/page-types.md).
 * - 줄 칸(고정 영역·별자리 그룹)은 위젯을 여러 개 담고, beforeId 앞(없으면 맨 끝)에 끼운다.
 * - 한 칸(지면·다이어리 면·바탕화면 아이콘 칸)이 이미 차 있으면 원래 위젯과 자리를 바꾼다.
 *   옮긴 위젯이 다른 칸에 있었으면 원래 위젯은 그 칸으로, 자유 배치였으면 그 자리(자유 배치 위치)로 간다.
 * - 고정 영역 위젯은 첫 탭의 items에, 나머지는 지금 탭의 items에 둔다 — 어느 탭에서든 고정 영역에 넣고 뺄 수 있다.
 */
export type PlaceTarget =
  | { slot: string; beforeId?: string }
  /** 자유 배치로. anchor가 없으면 넣기 전 자리로 돌아간다. */
  | { free: StickerAnchor | null };

export interface PlaceResult {
  doc: LayoutDocument;
  /** 원래 칸에 있던 위젯을 옮겼을 때 보여줄 안내. */
  notice?: string;
}

const isListSlot = (slot: string) => slot === SIDEBAR_SLOT || isGroupSlot(slot);

export function placeItem(full: LayoutDocument, tabId: string, id: string, target: PlaceTarget): PlaceResult {
  const layout = full.pageLayout;
  const onMain = tabId === MAIN_TAB_ID || !full.pageTabs?.tabs.some((t) => t.id === tabId);
  let main = full.items;
  let tab = onMain ? main : tabItems(full, tabId);
  const active = activeSlotIds(layout, tabId);

  const item = tab.find((it) => it.id === id) ?? main.find((it) => it.id === id);
  if (!item) return { doc: full };
  const fromSlot = item.slot && active.has(item.slot) ? item.slot : undefined;

  if ("slot" in target) {
    if (!active.has(target.slot)) return { doc: full };
    if (!isListSlot(target.slot) && fromSlot === target.slot) return { doc: full };
    if (target.beforeId === id) return { doc: full };
  }

  function take(itemId: string): LayoutItem | undefined {
    const found = tab.find((it) => it.id === itemId) ?? main.find((it) => it.id === itemId);
    if (!found) return undefined;
    main = main.filter((it) => it.id !== itemId);
    tab = onMain ? main : tab.filter((it) => it.id !== itemId);
    return found;
  }
  function put(next: LayoutItem) {
    if (onMain || next.slot === SIDEBAR_SLOT) {
      main = [...main, next];
      if (onMain) tab = main;
    } else {
      tab = [...tab, next];
    }
  }
  /** 줄 칸 순서를 0,1,2…로 다시 매긴다. movedId를 beforeId 앞(없으면 맨 끝)에 둔다. */
  function reorder(slot: string, movedId: string, beforeId?: string) {
    const list = slot === SIDEBAR_SLOT ? main : tab;
    const row = list
      .filter((it) => it.slot === slot && it.id !== movedId)
      .sort((a, b) => (a.slotOrder ?? 0) - (b.slotOrder ?? 0));
    const moved = list.find((it) => it.id === movedId);
    if (moved) {
      const at = beforeId ? row.findIndex((it) => it.id === beforeId) : -1;
      row.splice(at < 0 ? row.length : at, 0, moved);
    }
    const order = new Map(row.map((it, i) => [it.id, i]));
    const renumber = (items: LayoutItem[]) =>
      items.map((it) => (order.has(it.id) ? { ...it, slotOrder: order.get(it.id) } : it));
    main = renumber(main);
    tab = onMain ? main : renumber(tab);
  }

  let notice: string | undefined;
  const moving = take(id)!;

  if ("free" in target) {
    const maxZ = [...main, ...tab].reduce((m, it) => Math.max(m, it.z), 0);
    put({
      ...moving,
      slot: undefined,
      slotOrder: undefined,
      anchor: target.free ?? moving.anchor,
      // 칸에서 꺼낸 위젯은 다른 자유 배치에 가리지 않게 맨 위로.
      z: fromSlot ? maxZ + 1 : moving.z,
    });
  } else if (isListSlot(target.slot)) {
    put({ ...moving, slot: target.slot, slotOrder: Number.MAX_SAFE_INTEGER });
    reorder(target.slot, id, target.beforeId);
  } else {
    const occupant = tab.find((it) => it.slot === target.slot);
    put({ ...moving, slot: target.slot, slotOrder: undefined });
    if (occupant) {
      const out = take(occupant.id)!;
      if (fromSlot) {
        put({ ...out, slot: fromSlot, slotOrder: moving.slotOrder });
        if (isListSlot(fromSlot)) reorder(fromSlot, out.id, nextInRow(full, tabId, fromSlot, moving));
        notice = `원래 있던 위젯은 ${slotLabel(layout, fromSlot, tabId) ?? "다른 칸"}(으)로 옮겼어요.`;
      } else {
        // 자유 배치에서 넣었으면 원래 위젯이 그 자리로 나온다.
        put({ ...out, slot: undefined, slotOrder: undefined, anchor: moving.anchor });
        notice = "원래 있던 위젯은 넣은 위젯이 있던 자리(자유 배치)로 옮겼어요.";
      }
    }
  }

  const doc: LayoutDocument = onMain
    ? { ...full, items: main }
    : {
        ...full,
        items: main,
        pageTabs: full.pageTabs && {
          ...full.pageTabs,
          tabs: full.pageTabs.tabs.map((t) => (t.id === tabId ? { ...t, items: tab } : t)),
        },
      };
  return { doc, notice };
}

/** 줄 칸에서 item 바로 다음 위젯의 id(자리 바꾸기로 들어오는 위젯을 같은 순서 자리에 끼우려고). */
function nextInRow(full: LayoutDocument, tabId: string, slot: string, item: LayoutItem): string | undefined {
  const list = slot === SIDEBAR_SLOT ? full.items : tabItems(full, tabId);
  const row = list.filter((it) => it.slot === slot).sort((a, b) => (a.slotOrder ?? 0) - (b.slotOrder ?? 0));
  const idx = row.findIndex((it) => it.id === item.id);
  return idx >= 0 ? row[idx + 1]?.id : undefined;
}

/** 자유 배치 위젯을 화면 위→아래, 왼쪽→오른쪽 순으로(자동 채우기 순서). 스티커는 꾸밈이라 넣지 않는다. */
function freeWidgetsInReadingOrder(items: LayoutItem[], active: Set<string>): LayoutItem[] {
  const pos = (it: LayoutItem) =>
    it.anchor.mode === "page"
      ? { y: it.anchor.yPx, x: it.anchor.xPercent }
      : { y: it.anchor.dy, x: it.anchor.dx * 100 };
  return items
    .filter((it) => it.kind === "widget" && !(it.slot && active.has(it.slot)))
    .sort((a, b) => {
      const pa = pos(a);
      const pb = pos(b);
      // 세로로 40px 안쪽이면 같은 줄로 보고 왼쪽부터.
      return Math.abs(pa.y - pb.y) > 40 ? pa.y - pb.y : pa.x - pb.x;
    });
}

/**
 * 빈 칸 자동 채우기: 지금 탭의 자유 배치 위젯을 위에서부터 차례로 빈 칸(지면·다이어리 면·바탕화면 아이콘 칸)에 넣는다.
 * 별자리 캔버스는 칸이 그룹이라 첫 그룹에 모두 넣는다(그룹 안에서 자동 정렬). 고정 영역에는 넣지 않는다.
 * 넣은 위젯 수를 같이 돌려준다.
 */
export function autoFillSlots(full: LayoutDocument, tabId: string): { doc: LayoutDocument; count: number } {
  const active = activeSlotIds(full.pageLayout, tabId);
  const onMain = tabId === MAIN_TAB_ID || !full.pageTabs?.tabs.some((t) => t.id === tabId);
  const tab = onMain ? full.items : tabItems(full, tabId);
  const widgets = freeWidgetsInReadingOrder(tab, active);
  const pageSlotIds = pageSlots(full.pageLayout, tabId).map((s) => s.id);
  const group = pageSlotIds.find(isGroupSlot);
  const empty = group ? [] : pageSlotIds.filter((id) => !tab.some((it) => it.slot === id));

  let doc = full;
  let count = 0;
  widgets.forEach((w, i) => {
    const slot = group ?? empty[i];
    if (!slot) return;
    doc = placeItem(doc, tabId, w.id, { slot }).doc;
    count += 1;
  });
  return { doc, count };
}

/** 칸 모두 비우기: 지금 탭의 페이지 칸·그룹에 든 위젯을 넣기 전 자리(자유 배치)로 꺼낸다. 고정 영역은 그대로. */
export function emptyPageSlots(full: LayoutDocument, tabId: string): { doc: LayoutDocument; count: number } {
  const active = activeSlotIds(full.pageLayout, tabId);
  const onMain = tabId === MAIN_TAB_ID || !full.pageTabs?.tabs.some((t) => t.id === tabId);
  const tab = onMain ? full.items : tabItems(full, tabId);
  const slotted = tab.filter((it) => it.slot && it.slot !== SIDEBAR_SLOT && active.has(it.slot));
  let doc = full;
  for (const it of slotted) doc = placeItem(doc, tabId, it.id, { free: null }).doc;
  return { doc, count: slotted.length };
}
