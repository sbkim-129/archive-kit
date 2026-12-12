import { describe, expect, it } from "vitest";
import { doc, widget } from "@/test/fixtures";
import type { LayoutItem, PageLayout } from "./types";
import { MAIN_TAB_ID } from "./page-tabs";
import { autoFillSlots, emptyPageSlots, placeItem } from "./slot-place";

/** 에디토리얼 표지형(ed1~ed4) + 왼쪽 고정 영역. */
const layout: PageLayout = {
  type: "editorial",
  editorial: { template: "cover" },
  sidebar: { enabled: true, side: "left", width: 260 },
};

const find = (items: LayoutItem[], id: string) => items.find((it) => it.id === id)!;

describe("placeItem — 칸 넣기·옮기기·꺼내기", () => {
  it("빈 칸에 넣으면 칸 이름이 붙고 자유 배치 자리(anchor)는 그대로 남는다", () => {
    const a = widget("a", { anchor: { mode: "page", xPercent: 5, yPx: 50 } });
    const { doc: out, notice } = placeItem(doc([a], { pageLayout: layout }), MAIN_TAB_ID, "a", { slot: "ed1" });
    const placed = find(out.items, "a");
    expect(placed.slot).toBe("ed1");
    expect(placed.anchor).toEqual(a.anchor);
    expect(notice).toBeUndefined();
  });

  it("찬 칸에 자유 배치 위젯을 넣으면 원래 위젯이 그 자리로 나온다(자리 바꾸기)", () => {
    const a = widget("a", { anchor: { mode: "page", xPercent: 5, yPx: 50 } });
    const b = widget("b", { slot: "ed1" });
    const { doc: out, notice } = placeItem(doc([a, b], { pageLayout: layout }), MAIN_TAB_ID, "a", { slot: "ed1" });
    expect(find(out.items, "a").slot).toBe("ed1");
    expect(find(out.items, "b").slot).toBeUndefined();
    expect(find(out.items, "b").anchor).toEqual(a.anchor);
    expect(notice).toBeTruthy();
  });

  it("칸끼리 옮기면 두 위젯이 칸을 바꾼다", () => {
    const a = widget("a", { slot: "ed2" });
    const b = widget("b", { slot: "ed1" });
    const { doc: out } = placeItem(doc([a, b], { pageLayout: layout }), MAIN_TAB_ID, "a", { slot: "ed1" });
    expect(find(out.items, "a").slot).toBe("ed1");
    expect(find(out.items, "b").slot).toBe("ed2");
  });

  it("고정 영역(줄 칸)에는 여러 개가 들어가고 beforeId 앞에 끼운다", () => {
    const s1 = widget("s1", { slot: "sidebar", slotOrder: 0 });
    const s2 = widget("s2", { slot: "sidebar", slotOrder: 1 });
    const n = widget("n");
    const { doc: out } = placeItem(doc([s1, s2, n], { pageLayout: layout }), MAIN_TAB_ID, "n", {
      slot: "sidebar",
      beforeId: "s2",
    });
    const order = out.items
      .filter((it) => it.slot === "sidebar")
      .sort((x, y) => (x.slotOrder ?? 0) - (y.slotOrder ?? 0))
      .map((it) => it.id);
    expect(order).toEqual(["s1", "n", "s2"]);
  });

  it("칸에서 꺼내면 자유 배치 맨 위(z 최대 + 1)로", () => {
    const a = widget("a", { slot: "ed1", z: 1 });
    const b = widget("b", { z: 7 });
    const { doc: out } = placeItem(doc([a, b], { pageLayout: layout }), MAIN_TAB_ID, "a", { free: null });
    expect(find(out.items, "a").slot).toBeUndefined();
    expect(find(out.items, "a").z).toBe(8);
  });

  it("지금 없는 칸으로는 넣지 않는다", () => {
    const start = doc([widget("a")], { pageLayout: layout });
    expect(placeItem(start, MAIN_TAB_ID, "a", { slot: "ed9" }).doc).toBe(start);
  });

  it("두 번째 탭에서 넣으면 그 탭 항목만 바뀌고, 고정 영역은 첫 탭에 들어간다", () => {
    const start = doc([widget("main1")], {
      pageLayout: layout,
      pageTabs: { mainLabel: "첫", tabs: [{ id: "t2", label: "둘", items: [widget("x"), widget("y")] }] },
    });
    const toPage = placeItem(start, "t2", "x", { slot: "ed1" }).doc;
    expect(find(toPage.pageTabs!.tabs[0].items, "x").slot).toBe("ed1");
    expect(toPage.items.map((i) => i.id)).toEqual(["main1"]);

    const toSide = placeItem(start, "t2", "y", { slot: "sidebar" }).doc;
    expect(find(toSide.items, "y").slot).toBe("sidebar");
    expect(toSide.pageTabs!.tabs[0].items.some((i) => i.id === "y")).toBe(false);
  });
});

describe("빈 칸 자동 채우기 / 칸 모두 비우기", () => {
  it("자유 배치 위젯을 위→아래 순서로 빈 칸에 넣고, 스티커와 고정 영역은 건드리지 않는다", () => {
    const top = widget("top", { anchor: { mode: "page", xPercent: 0, yPx: 10 } });
    const low = widget("low", { anchor: { mode: "page", xPercent: 0, yPx: 500 } });
    const side = widget("side", { slot: "sidebar", slotOrder: 0 });
    const filled = widget("filled", { slot: "ed1" });
    const sticker = {
      id: "st",
      kind: "sticker" as const,
      assetId: "x",
      anchor: { mode: "page" as const, xPercent: 0, yPx: 0 },
      size: { w: 10, h: 10 },
      rotation: 0,
      z: 1,
    };
    const { doc: out, count } = autoFillSlots(
      doc([low, top, side, filled, sticker], { pageLayout: layout }),
      MAIN_TAB_ID,
    );
    expect(count).toBe(2);
    expect(find(out.items, "top").slot).toBe("ed2");
    expect(find(out.items, "low").slot).toBe("ed3");
    expect(find(out.items, "side").slot).toBe("sidebar");
    expect(find(out.items, "st").slot).toBeUndefined();
  });

  it("비우기는 페이지 칸만 꺼내고 고정 영역은 그대로", () => {
    const { doc: out, count } = emptyPageSlots(
      doc([widget("a", { slot: "ed1" }), widget("s", { slot: "sidebar" })], { pageLayout: layout }),
      MAIN_TAB_ID,
    );
    expect(count).toBe(1);
    expect(find(out.items, "a").slot).toBeUndefined();
    expect(find(out.items, "s").slot).toBe("sidebar");
  });
});
