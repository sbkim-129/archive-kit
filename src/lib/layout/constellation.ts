import type { ConstellationGroup, ConstellationSetting, ConstellationSize, LayoutItem, PageLayout } from "./types";
import { MAIN_TAB_ID } from "./page-tabs";

/**
 * 별자리 캔버스(docs/features/page-types.md). 판 크기·그룹·별자리 선 위치를 방문자 화면과 편집 화면이 같이 쓴다.
 * 자유 배치 위젯은 판 좌표(폭 기준 % + px)로, 그룹 위젯은 그룹 자리에서 정해진 간격으로 자동 정렬된다.
 */

export const CONSTELLATION_SIZES: { id: ConstellationSize; label: string; width: number; height: number }[] = [
  { id: "s", label: "작게", width: 1600, height: 1200 },
  { id: "m", label: "보통", width: 2400, height: 1600 },
  { id: "l", label: "크게", width: 3200, height: 2200 },
];
export const CONSTELLATION_DEFAULT = { size: "m" as ConstellationSize, space: true, stars: true, lines: true };
export const GROUP_SLOT_PREFIX = "g:";
export const GROUP_COLUMNS_MAX = 6;
export const GROUP_GAP_MIN = 8;
export const GROUP_GAP_MAX = 64;
/** 그룹 "위젯 폭 맞추기" 범위(px). */
export const GROUP_ITEM_WIDTH_MIN = 120;
export const GROUP_ITEM_WIDTH_MAX = 800;
export const GROUP_ITEM_WIDTH_DEFAULT = 320;
/** 그룹 이름표(별 + 글자)가 그룹 위로 올라가는 높이(px). 별자리 선은 이 별을 잇는다. */
export const GROUP_LABEL_OFFSET = 30;

export function constellationSize(setting: ConstellationSetting): { width: number; height: number } {
  const s = CONSTELLATION_SIZES.find((x) => x.id === setting.size) ?? CONSTELLATION_SIZES[1];
  return { width: s.width, height: s.height };
}

/** 별자리 캔버스 타입이면 그 설정(기본값 채움), 아니면 null. */
export function activeConstellation(
  layout: PageLayout | undefined,
): (typeof CONSTELLATION_DEFAULT & ConstellationSetting) | null {
  return layout?.type === "canvas" ? { ...CONSTELLATION_DEFAULT, ...layout.canvas } : null;
}

export function groupSlot(groupId: string): string {
  return `${GROUP_SLOT_PREFIX}${groupId}`;
}

export function isGroupSlot(slot: string | undefined): boolean {
  return Boolean(slot?.startsWith(GROUP_SLOT_PREFIX));
}

/** 그 탭의 그룹들(별자리 선을 잇는 순서). */
export function groupsOf(setting: ConstellationSetting, tabId: string = MAIN_TAB_ID): ConstellationGroup[] {
  return (setting.groups ?? []).filter((g) => (g.tab ?? MAIN_TAB_ID) === tabId);
}

/** 그룹 id → 그 그룹 위젯들(순서대로). */
export function groupItems(items: LayoutItem[], groups: ConstellationGroup[]): Map<string, LayoutItem[]> {
  const map = new Map<string, LayoutItem[]>(groups.map((g) => [g.id, []]));
  for (const it of items) {
    if (!isGroupSlot(it.slot)) continue;
    map.get(it.slot!.slice(GROUP_SLOT_PREFIX.length))?.push(it);
  }
  for (const list of map.values()) list.sort((a, b) => (a.slotOrder ?? 0) - (b.slotOrder ?? 0));
  return map;
}

/** 그룹 별(별자리 선이 잇는 점) 자리. */
export function groupStar(group: ConstellationGroup): { x: number; y: number } {
  return { x: group.x + 6, y: group.y - GROUP_LABEL_OFFSET + 10 };
}

/** 새 그룹을 놓을 자리 — 앞 그룹들과 겹치지 않게 조금씩 비켜 놓는다. */
export function newGroupPosition(setting: ConstellationSetting, tabId: string): { x: number; y: number } {
  const n = groupsOf(setting, tabId).length;
  return { x: 160 + (n % 4) * 420, y: 160 + Math.floor(n / 4) * 360 };
}

/** 그룹 안 위젯 하나의 크기 — 폭 맞추기를 켰으면 그 폭, 아니면 위젯 크기 그대로. */
export function groupItemSize(group: ConstellationGroup, item: LayoutItem): { width: number; height: number } {
  return { width: group.itemWidth ?? item.size.w, height: item.size.h };
}
