import { describe, expect, it } from "vitest";
import { widget } from "@/test/fixtures";
import type { PageLayout } from "./types";
import {
  activeSlotIds,
  contentMaxWidth,
  freeItems,
  mobileOrderedItems,
  pageSlotItems,
  pageSlotItemsInOrder,
  pageSlots,
  slotLabel,
} from "./page-layout";

const editorial: PageLayout = { type: "editorial", editorial: { template: "newspaper" } };
const diary: PageLayout = { type: "diary", diary: { faces: { main: { left: "two", right: "full" }, t2: { left: "photo" } } } };
const desktop: PageLayout = { type: "desktop", desktop: { dock: "left" } };
const canvas: PageLayout = {
  type: "canvas",
  canvas: {
    groups: [
      { id: "a", label: "하나", x: 0, y: 0, columns: 2, gap: 16 },
      { id: "b", label: "", x: 0, y: 0, columns: 2, gap: 16 },
      { id: "c", tab: "t2", label: "둘째 탭", x: 0, y: 0, columns: 2, gap: 16 },
    ],
  },
};
const ids = (layout: PageLayout | undefined, tabId?: string) => pageSlots(layout, tabId).map((s) => s.id);

describe("페이지 타입별 칸 목록(pageSlots)", () => {
  it("세로 스크롤·타입 없음은 칸이 없다", () => {
    expect(ids(undefined)).toEqual([]);
    expect(ids({ type: "scroll" })).toEqual([]);
    expect(ids({ sidebar: { enabled: true, side: "left", width: 260 } })).toEqual([]);
  });

  it("에디토리얼: 템플릿의 지면 칸", () => {
    expect(ids(editorial)).toEqual(["ed1", "ed2", "ed3", "ed4"]);
    expect(pageSlots(editorial)[0].label).toBe("지면 · 제호");
  });

  it("다이어리: 장(탭)마다 면 칸이 다르다", () => {
    expect(ids(diary)).toEqual(["L1", "L2", "R1"]);
    expect(ids(diary, "t2")).toEqual(["L1", "L2"]);
    expect(ids(diary, "없는장")).toEqual([]);
  });

  it("바탕화면: 아이콘 칸", () => {
    expect(ids(desktop)).toEqual(["D1", "D2", "D3", "D4"]);
    expect(ids({ type: "desktop", desktop: { dock: "bottom" } })).toHaveLength(6);
    expect(ids({ type: "desktop" })).toEqual([]);
  });

  it("별자리 캔버스: 그 탭의 그룹", () => {
    expect(ids(canvas)).toEqual(["g:a", "g:b"]);
    expect(ids(canvas, "t2")).toEqual(["g:c"]);
    expect(pageSlots(canvas).map((s) => s.label)).toEqual(["그룹 · 하나", "그룹 · 이름 없음"]);
  });

  it("타입이 다르면 다른 타입 설정은 무시한다", () => {
    expect(ids({ ...diary, type: "editorial" })).toEqual(["ed1", "ed2", "ed3", "ed4"]);
  });
});

describe("칸에 든 아이템", () => {
  const withSidebar: PageLayout = { ...editorial, sidebar: { enabled: true, side: "right", width: 240 } };
  const items = [
    widget("free"),
    widget("in2", { slot: "ed2" }),
    widget("in1", { slot: "ed1" }),
    widget("dup1", { slot: "ed1" }),
    widget("side", { slot: "sidebar" }),
    widget("gone", { slot: "ed9" }),
  ];

  it("켜진 칸 이름에는 고정 영역이 들어간다", () => {
    expect([...activeSlotIds(withSidebar)]).toEqual(["ed1", "ed2", "ed3", "ed4", "sidebar"]);
    expect([...activeSlotIds(editorial)]).not.toContain("sidebar");
  });

  it("없는 칸·꺼진 고정 영역에 든 아이템은 자유 층에 보인다", () => {
    expect(freeItems(items, withSidebar).map((i) => i.id)).toEqual(["free", "gone"]);
    expect(freeItems(items, editorial).map((i) => i.id)).toEqual(["free", "side", "gone"]);
    expect(freeItems(items, undefined).map((i) => i.id)).toEqual(["free", "in2", "in1", "dup1", "side", "gone"]);
  });

  it("칸 하나에 하나(겹치면 먼저 것), 휴대폰 순서는 칸 순서", () => {
    expect(pageSlotItems(items, withSidebar).get("ed1")?.id).toBe("in1");
    expect(pageSlotItemsInOrder(items, withSidebar).map((i) => i.id)).toEqual(["in1", "in2"]);
  });

  it("별자리 그룹은 칸 하나에 여러 개 — 그룹 순서, 그룹 안 순서대로", () => {
    const grouped = [
      widget("b1", { slot: "g:b", slotOrder: 0 }),
      widget("a2", { slot: "g:a", slotOrder: 1 }),
      widget("a1", { slot: "g:a", slotOrder: 0 }),
      widget("other", { slot: "g:c" }),
    ];
    expect(pageSlotItemsInOrder(grouped, canvas).map((i) => i.id)).toEqual(["a1", "a2", "b1"]);
  });

  it("칸 이름표", () => {
    expect(slotLabel(withSidebar, "sidebar")).toBe("고정 영역");
    expect(slotLabel(withSidebar, "ed2")).toBe("지면 · 칼럼 1");
    expect(slotLabel(withSidebar, "ed9")).toBeNull();
    expect(slotLabel(withSidebar, undefined)).toBeNull();
  });

  it("휴대폰: 칸에 든 위젯이 맨 앞, 가로 꽉", () => {
    const out = mobileOrderedItems([widget("s", { mobile: { order: 5, span: 1 } })], [widget("f")]);
    expect(out.map((i) => i.id)).toEqual(["s", "f"]);
    expect(out[0].mobile).toEqual({ span: 1, order: -100000 });
  });
});

describe("본문 최대 폭(contentMaxWidth)", () => {
  const sidebar = { enabled: true, side: "left" as const, width: 260 };
  it("기본 1040, 고정 영역을 켜면 그만큼 넓힌다", () => {
    expect(contentMaxWidth(undefined)).toBe(1040);
    expect(contentMaxWidth(editorial)).toBe(1040);
    expect(contentMaxWidth(diary)).toBe(1040);
    expect(contentMaxWidth({ sidebar })).toBe(1040 + 260 + 24);
  });
  it("바탕화면·별자리 캔버스는 1.6배까지 넓게", () => {
    expect(contentMaxWidth(desktop)).toBe(1664);
    expect(contentMaxWidth(canvas)).toBe(1664);
    expect(contentMaxWidth({ ...canvas, sidebar })).toBe(1664 + 260 + 24);
  });
});
