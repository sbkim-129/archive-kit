import { describe, expect, it } from "vitest";
import { doc, widget } from "@/test/fixtures";
import { MAIN_TAB_ID, applyTabView, resolveTabStyle, tabItems, tabList, viewOfTab } from "./page-tabs";

const tabbed = doc([widget("a")], {
  pageTabs: { mainLabel: "소개", tabs: [{ id: "t2", label: "기록", items: [widget("b")] }] },
});

describe("페이지 탭", () => {
  it("탭을 안 쓰면 탭 줄이 비어 있다", () => {
    expect(tabList(undefined)).toEqual([]);
    expect(tabList({ mainLabel: "x", tabs: [] })).toEqual([]);
  });

  it("첫 탭 + 나머지 탭 목록", () => {
    expect(tabList(tabbed.pageTabs)).toEqual([
      { id: MAIN_TAB_ID, label: "소개" },
      { id: "t2", label: "기록" },
    ]);
  });

  it("없는 탭은 첫 탭 항목으로", () => {
    expect(tabItems(tabbed, "t2").map((i) => i.id)).toEqual(["b"]);
    expect(tabItems(tabbed, "없음").map((i) => i.id)).toEqual(["a"]);
  });

  it("탭 보기로 고친 뒤 되돌려 넣으면 그 탭만 바뀐다", () => {
    const view = viewOfTab(tabbed, "t2");
    const edited = { ...view, items: [...view.items, widget("c")] };
    const back = applyTabView(tabbed, "t2", edited);
    expect(back.items.map((i) => i.id)).toEqual(["a"]);
    expect(back.pageTabs?.tabs[0].items.map((i) => i.id)).toEqual(["b", "c"]);
  });

  it("탭 모양 auto는 테마를 보고 고른다", () => {
    expect(resolveTabStyle("auto", { borderWidth: 3 })).toBe("box");
    expect(resolveTabStyle("auto", { radius: 12 })).toBe("pill");
    expect(resolveTabStyle(undefined, {})).toBe("underline");
    expect(resolveTabStyle("pill", { borderWidth: 3 })).toBe("pill");
  });
});
