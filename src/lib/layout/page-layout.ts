import type { LayoutItem, PageLayout, SidebarSetting } from "./types";
import { DESKTOP_MAX_SCALE } from "./desktop";
import { MAIN_TAB_ID } from "./page-tabs";
import { pageTypeInfo } from "./page-types";

/**
 * 칸 계산(docs/features/page-types.md): 2단 고정 영역과, 페이지 타입이 정한 칸에 든 아이템 찾기.
 * 방문자 화면과 편집 화면이 같은 규칙을 쓰게 여기 모은다. 타입마다 다른 규칙(칸 목록 등)은 page-types.ts 등록부에 있다.
 */

export { activeEditorial } from "./editorial";

/** 2단 고정 영역 칸 이름. */
export const SIDEBAR_SLOT = "sidebar";
/** 고정 영역과 본문 사이 간격(px). */
export const SIDEBAR_GAP = 24;
export const SIDEBAR_WIDTH_MIN = 180;
export const SIDEBAR_WIDTH_MAX = 380;
/** 처음 켤 때 기본값. */
export const SIDEBAR_DEFAULT: SidebarSetting = { enabled: true, side: "left", width: 260 };
/** 칸에 든 위젯 높이 범위(px). */
export const SLOT_HEIGHT_MIN = 60;
export const SLOT_HEIGHT_MAX = 900;
/** 칸에서 "원래 크기"로 둘 때 위젯 폭 범위(px). 칸보다 넓으면 칸에 맞춰 줄어든다. */
export const SLOT_WIDTH_MIN = 40;
export const SLOT_WIDTH_MAX = 1040;
/** 홈·페어 본문 기본 폭(px). */
export const PAGE_CONTENT_WIDTH = 1040;

/** 켜져 있는 고정 영역 설정. 꺼져 있으면 null. */
export function activeSidebar(layout: PageLayout | undefined): SidebarSetting | null {
  return layout?.sidebar?.enabled ? layout.sidebar : null;
}

/** 고정 영역에 든 아이템(순서대로). 고정 영역이 꺼져 있으면 빈 배열 — 그 아이템들은 자유 층 원래 자리로 보인다. */
export function sidebarItems(items: LayoutItem[], sidebar: SidebarSetting | null): LayoutItem[] {
  if (!sidebar) return [];
  return items.filter((it) => it.slot === SIDEBAR_SLOT).sort((a, b) => (a.slotOrder ?? 0) - (b.slotOrder ?? 0));
}

/**
 * 지면·다이어리처럼 페이지 타입이 정한 칸(고정 영역 제외). 다이어리는 장(탭)마다 면 배치가 달라서 tabId가 필요하다.
 * 휴대폰에서 쌓이는 순서대로.
 */
export function pageSlots(
  layout: PageLayout | undefined,
  tabId: string = MAIN_TAB_ID,
): { id: string; label: string }[] {
  return pageTypeInfo(layout).slots(layout, tabId);
}

/** 지금 켜져 있는 칸 이름들. 여기 없는 칸에 든 아이템(꺼진 고정 영역, 바꾼 템플릿에 없는 칸)은 자유 층에 보인다. */
export function activeSlotIds(layout: PageLayout | undefined, tabId: string = MAIN_TAB_ID): Set<string> {
  const ids = new Set(pageSlots(layout, tabId).map((s) => s.id));
  if (activeSidebar(layout)) ids.add(SIDEBAR_SLOT);
  return ids;
}

/** 아이템이 지금 켜진 칸에 들어 있는지. */
export function isSlotted(item: LayoutItem, layout: PageLayout | undefined, tabId?: string): boolean {
  return Boolean(item.slot && activeSlotIds(layout, tabId).has(item.slot));
}

/** 자유 층에 보일 아이템. */
export function freeItems(items: LayoutItem[], layout: PageLayout | undefined, tabId?: string): LayoutItem[] {
  const active = activeSlotIds(layout, tabId);
  return items.filter((it) => !it.slot || !active.has(it.slot));
}

/** 페이지 칸(지면·다이어리) 이름 → 그 칸의 아이템(칸 하나에 하나, 겹치면 먼저 것). */
export function pageSlotItems(
  items: LayoutItem[],
  layout: PageLayout | undefined,
  tabId?: string,
): Map<string, LayoutItem> {
  const map = new Map<string, LayoutItem>();
  const ids = new Set(pageSlots(layout, tabId).map((s) => s.id));
  for (const it of items) if (it.slot && ids.has(it.slot) && !map.has(it.slot)) map.set(it.slot, it);
  return map;
}

/** 페이지 칸에 든 아이템을 휴대폰에서 쌓을 순서대로(빈 칸은 빼고). */
export function pageSlotItemsInOrder(
  items: LayoutItem[],
  layout: PageLayout | undefined,
  tabId?: string,
): LayoutItem[] {
  // 칸 하나에 여러 위젯을 담는 타입(별자리 그룹)은 타입이 순서를 정한다.
  const inOrder = pageTypeInfo(layout).slotItemsInOrder;
  if (inOrder) return inOrder(items, layout, tabId ?? MAIN_TAB_ID);
  const map = pageSlotItems(items, layout, tabId);
  return pageSlots(layout, tabId)
    .map((s) => map.get(s.id))
    .filter((it): it is LayoutItem => Boolean(it));
}

/** 칸 이름을 사람이 읽는 이름으로(오른쪽 패널 안내용). */
export function slotLabel(layout: PageLayout | undefined, slot: string | undefined, tabId?: string): string | null {
  if (!slot) return null;
  if (slot === SIDEBAR_SLOT) return "고정 영역";
  return pageSlots(layout, tabId).find((s) => s.id === slot)?.label ?? null;
}

/**
 * 휴대폰(2칸 그리드)에서 보일 순서: 칸에 든 위젯(고정 영역 → 지면·다이어리 칸 순)이 맨 위에 한 줄씩(가로 꽉), 그다음 자유 층.
 * 휴대폰 순서(mobile.order)를 따로 정해 둔 자유 층 위젯보다 항상 앞에 오도록 큰 음수 순서를 준다.
 */
export function mobileOrderedItems(side: LayoutItem[], free: LayoutItem[]): LayoutItem[] {
  return [...side.map((it, i) => ({ ...it, mobile: { span: 2 as const, ...it.mobile, order: -100000 + i } })), ...free];
}

/**
 * 본문 최대 폭. 고정 영역을 켜면 자유 배치 판(1040px)이 좁아지지 않게 그만큼 넓힌다.
 * 한 화면 바탕화면·별자리 캔버스는 큰 화면을 넓게 쓰도록(최대 1.6배 폭) 더 넓게 둔다.
 */
export function contentMaxWidth(layout: PageLayout | undefined): number {
  const sidebar = activeSidebar(layout);
  const wide = pageTypeInfo(layout).wide;
  const base = wide ? Math.round(PAGE_CONTENT_WIDTH * DESKTOP_MAX_SCALE) : PAGE_CONTENT_WIDTH;
  return sidebar ? base + sidebar.width + SIDEBAR_GAP : base;
}

/** 다음에 고정 영역에 넣을 아이템의 순서 값(맨 아래). */
export function nextSlotOrder(items: LayoutItem[], slot: string): number {
  return items.filter((it) => it.slot === slot).reduce((m, it) => Math.max(m, (it.slotOrder ?? 0) + 1), 0);
}

/** 같은 칸 줄 안에서 한 칸 위/아래로 옮긴다(순서 값을 0,1,2…로 다시 매긴다). */
export function moveInSlot(items: LayoutItem[], id: string, direction: "up" | "down"): LayoutItem[] {
  const target = items.find((it) => it.id === id);
  if (!target?.slot) return items;
  const row = items.filter((it) => it.slot === target.slot).sort((a, b) => (a.slotOrder ?? 0) - (b.slotOrder ?? 0));
  const idx = row.findIndex((it) => it.id === id);
  const swap = direction === "up" ? idx - 1 : idx + 1;
  if (swap < 0 || swap >= row.length) return items;
  [row[idx], row[swap]] = [row[swap], row[idx]];
  const order = new Map(row.map((it, i) => [it.id, i]));
  return items.map((it) => (order.has(it.id) ? { ...it, slotOrder: order.get(it.id) } : it));
}
