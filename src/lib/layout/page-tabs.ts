import type { LayoutDocument, LayoutItem, PageTabs, PageTabStyle, ThemeOverrides } from "./types";

/** 첫 탭(LayoutDocument.items에 담긴 탭)의 id. */
export const MAIN_TAB_ID = "main";

/** 탭 줄에 보여줄 탭 목록(첫 탭 포함). 탭을 안 쓰면 빈 배열. */
export function tabList(pageTabs: PageTabs | undefined): { id: string; label: string }[] {
  if (!pageTabs || pageTabs.tabs.length === 0) return [];
  return [{ id: MAIN_TAB_ID, label: pageTabs.mainLabel }, ...pageTabs.tabs.map((t) => ({ id: t.id, label: t.label }))];
}

/** 탭 하나의 스티커·위젯. 없는 탭이면 첫 탭. */
export function tabItems(doc: Pick<LayoutDocument, "items" | "pageTabs">, tabId: string): LayoutItem[] {
  if (tabId === MAIN_TAB_ID) return doc.items;
  return doc.pageTabs?.tabs.find((t) => t.id === tabId)?.items ?? doc.items;
}

/** 편집기가 "지금 보고 있는 탭"만 다루게, 그 탭의 항목을 items 자리에 넣은 문서를 만든다. */
export function viewOfTab(doc: LayoutDocument, tabId: string): LayoutDocument {
  return tabId === MAIN_TAB_ID ? doc : { ...doc, items: tabItems(doc, tabId) };
}

/** viewOfTab으로 고친 문서를 원래 문서에 되돌려 넣는다(items는 그 탭 자리로, 나머지는 그대로). */
export function applyTabView(doc: LayoutDocument, tabId: string, view: LayoutDocument): LayoutDocument {
  if (tabId === MAIN_TAB_ID || !doc.pageTabs?.tabs.some((t) => t.id === tabId)) return view;
  const pageTabs = view.pageTabs ?? doc.pageTabs;
  return {
    ...view,
    items: doc.items,
    pageTabs: { ...pageTabs, tabs: pageTabs.tabs.map((t) => (t.id === tabId ? { ...t, items: view.items } : t)) },
  };
}

/** auto면 테마를 보고 탭 모양을 정한다: 굵은 테두리 → 상자, 둥근 모서리 → 알약, 그 밖 → 밑줄. */
export function resolveTabStyle(style: PageTabStyle | undefined, theme: ThemeOverrides): Exclude<PageTabStyle, "auto"> {
  if (style && style !== "auto") return style;
  if ((theme.borderWidth ?? 1) >= 2) return "box";
  if ((theme.radius ?? 0) >= 8) return "pill";
  return "underline";
}
