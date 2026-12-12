import { PAGE_TYPES, type LayoutItem, type PageLayout, type PageType } from "./types";
import { activeEditorial, editorialSlots } from "./editorial";
import { activeDiary, diarySlots } from "./diary";
import { activeDesktop, desktopCells } from "./desktop";
import { activeConstellation, groupItems, groupSlot, groupsOf } from "./constellation";

/**
 * 페이지 타입 등록부(리팩토링 R3, docs/features/page-types.md) — 타입마다 "이름·설명·칸 목록·판 폭" 같은 계산 규칙을 한곳에 둔다.
 * 화면 부품은 여기 없다(lib는 화면 없이 돈다):
 *   방문자 화면 → src/components/canvas/page-type-views.tsx
 *   편집 화면   → src/components/editor/page-types/index.tsx
 * 새 타입을 더할 때: types.ts의 PAGE_TYPES에 이름을 넣으면, 이 세 등록부에 항목을 채울 때까지 타입 검사(typecheck)가 실패한다.
 */
export interface PageTypeInfo {
  id: PageType;
  /** 편집 화면 "페이지 타입" 버튼 이름과 한 줄 설명. */
  label: string;
  hint: string;
  /** 편집 화면에서 탭을 부르는 말(다이어리는 "장"). */
  tabNoun: "탭" | "장";
  /** 큰 화면을 넓게 쓰는 타입(본문 최대 폭을 1.6배까지). */
  wide: boolean;
  /** 이 타입이 정한 칸(고정 영역 제외), 휴대폰에서 쌓이는 순서대로. 장(탭)마다 다를 수 있다. */
  slots(layout: PageLayout | undefined, tabId: string): { id: string; label: string }[];
  /** 칸 하나에 위젯을 여러 개 담는 타입만: 칸에 든 아이템을 휴대폰에서 쌓을 순서대로. 없으면 칸 하나에 하나. */
  slotItemsInOrder?(items: LayoutItem[], layout: PageLayout | undefined, tabId: string): LayoutItem[];
}

export const PAGE_TYPE_INFO: Record<PageType, PageTypeInfo> = {
  scroll: {
    id: "scroll",
    label: "세로 스크롤",
    hint: "아래로 길어지는 종이에 자유 배치",
    tabNoun: "탭",
    wide: false,
    slots: () => [],
  },
  editorial: {
    id: "editorial",
    label: "에디토리얼",
    hint: "잡지·신문 지면 칸 + 자유 배치",
    tabNoun: "탭",
    wide: false,
    slots(layout) {
      const setting = activeEditorial(layout);
      return setting ? editorialSlots(setting).map((s) => ({ id: s.id, label: `지면 · ${s.label}` })) : [];
    },
  },
  diary: {
    id: "diary",
    label: "펼친 다이어리",
    hint: "양면 책을 넘겨 보기 — 장을 늘려 여러 장",
    tabNoun: "장",
    wide: false,
    slots(layout, tabId) {
      const setting = activeDiary(layout);
      return setting ? diarySlots(setting, tabId).map((s) => ({ id: s.id, label: s.label })) : [];
    },
  },
  desktop: {
    id: "desktop",
    label: "한 화면 바탕화면",
    hint: "스크롤 없이 화면에 딱 맞는 한 장 — 탭마다 바탕화면 하나",
    tabNoun: "탭",
    wide: true,
    slots(layout) {
      const setting = activeDesktop(layout);
      return setting ? desktopCells(setting).map((c) => ({ id: c.id, label: c.label })) : [];
    },
  },
  canvas: {
    id: "canvas",
    label: "별자리 캔버스",
    hint: "사방으로 끌어서 둘러보는 넓은 판 — 위젯을 그룹으로 묶어 자동 정렬",
    tabNoun: "탭",
    wide: true,
    slots(layout, tabId) {
      const setting = activeConstellation(layout);
      if (!setting) return [];
      return groupsOf(setting, tabId).map((g) => ({ id: groupSlot(g.id), label: `그룹 · ${g.label || "이름 없음"}` }));
    },
    // 그룹은 칸 하나에 여러 위젯 — 그룹 순서대로, 그룹 안 순서대로.
    slotItemsInOrder(items, layout, tabId) {
      const setting = activeConstellation(layout);
      return setting ? [...groupItems(items, groupsOf(setting, tabId)).values()].flat() : [];
    },
  },
};

/** 편집 화면 "페이지 타입" 버튼 순서. */
export const PAGE_TYPE_LIST: PageTypeInfo[] = PAGE_TYPES.map((id) => PAGE_TYPE_INFO[id]);

/** 이 페이지의 타입. 안 정했거나 모르는 값이면 세로 스크롤. */
export function pageTypeOf(layout: PageLayout | undefined): PageType {
  const type = layout?.type;
  return type && type in PAGE_TYPE_INFO ? type : "scroll";
}

export function pageTypeInfo(layout: PageLayout | undefined): PageTypeInfo {
  return PAGE_TYPE_INFO[pageTypeOf(layout)];
}
