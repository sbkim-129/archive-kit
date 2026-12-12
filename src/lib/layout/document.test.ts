import { describe, expect, it } from "vitest";
import { doc, widget } from "@/test/fixtures";
import { LAYOUT_VERSION, normalizeLayoutDocument, validateLayoutDocument } from "./document";

const errorOf = (value: unknown) => {
  const result = validateLayoutDocument(value);
  return result.ok ? null : result.error;
};

describe("normalizeLayoutDocument — 읽을 때", () => {
  it("저장된 적이 없으면 기본 배치", () => {
    const out = normalizeLayoutDocument({}, () => [widget("core")]);
    expect(out.items.map((i) => i.id)).toEqual(["core"]);
    expect(out.theme).toEqual({});
    expect(out.blockSettings).toEqual({});
  });

  it("빈 배열로 저장한 것은 그대로 존중", () => {
    expect(normalizeLayoutDocument({ items: [] }, () => [widget("core")]).items).toEqual([]);
  });

  it("탭·페이지 타입 설정은 있을 때만 붙는다", () => {
    const out = normalizeLayoutDocument({ items: [] }, () => []);
    expect("pageTabs" in out).toBe(false);
    expect("pageLayout" in out).toBe(false);
  });
});

describe("normalizeLayoutDocument — 옛 위젯", () => {
  it("저장된 옛 위젯은 새 위젯으로 바꿔 넘긴다(첫 탭·나머지 탭 모두)", () => {
    const out = normalizeLayoutDocument(
      {
        items: [widget("a", { widgetType: "pairInfo" as never, config: { layout: "split" } })],
        pageTabs: { mainLabel: "첫", tabs: [{ id: "t2", label: "둘", items: [widget("b", { widgetType: "pairPostList" as never })] }] },
      },
      () => [],
    );
    expect(out.items[0]).toMatchObject({ id: "a", widgetType: "pairProfile", config: { style: "split", link: false } });
    expect(out.pageTabs?.tabs[0].items[0]).toMatchObject({ id: "b", widgetType: "postList" });
  });
});

describe("validateLayoutDocument — 저장할 때", () => {
  it("지금 저장된 데이터 모양(스티커·위젯·탭·고정 영역)은 통과하고 버전이 붙는다", () => {
    const sticker = {
      id: "st",
      kind: "sticker",
      assetId: "assets/library/a.png",
      anchor: { mode: "block", blockId: "b1", dx: 0.5, dy: -10 },
      size: { w: 96, h: 96 },
      rotation: -8,
      z: 3,
      mobile: { hide: true },
    };
    const value = doc([widget("a", { slot: "sidebar", slotOrder: 0, mobile: { order: 1, span: 2 } })], {
      theme: { preset: "kraft", customCss: ".x{}" },
      blockSettings: { b1: { calloutDisplay: "bubble" } },
      pageTabs: { mainLabel: "소개", tabs: [{ id: "t2", label: "기록", items: [widget("b"), sticker as never] }] },
      pageLayout: { sidebar: { enabled: true, side: "left", width: 260 } },
    });
    const result = validateLayoutDocument(value);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.doc.version).toBe(LAYOUT_VERSION);
      expect(result.doc.pageTabs).toEqual(value.pageTabs);
    }
  });

  it("옛 위젯이 든 문서(배포 전에 열어 둔 편집 화면)는 새 위젯으로 바꿔 저장한다", () => {
    const result = validateLayoutDocument(doc([widget("a", { widgetType: "pairInfo" as never, config: { layout: "tiles" } })]));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.doc.items[0]).toMatchObject({ widgetType: "pairProfile", config: { style: "tiles", link: false } });
  });

  it("모르는 칸이 더 있어도 지우지 않고 통과시킨다", () => {
    const result = validateLayoutDocument({ ...doc([]), somethingNew: 1 });
    expect(result.ok && (result.doc as unknown as { somethingNew: number }).somethingNew).toBe(1);
  });

  it("이상한 모양은 이유와 함께 거절", () => {
    expect(errorOf(null)).toBeTruthy();
    expect(errorOf({ theme: {}, blockSettings: {} })).toContain("아이템 목록");
    expect(errorOf(doc([widget("a"), widget("a")]))).toContain("같은 id");
    expect(errorOf(doc([widget("a", { widgetType: "nope" as never })]))).toContain("종류를 모르겠어요");
    expect(errorOf(doc([widget("a", { anchor: { mode: "page", xPercent: null as never, yPx: 1 } })]))).toContain("위치");
    expect(errorOf(doc([widget("a", { size: { w: -1, h: 10 } })]))).toContain("크기");
    expect(errorOf(doc([widget("a", { config: null as never })]))).toContain("설정");
    expect(errorOf(doc([], { theme: { customCss: "x".repeat(200_001) } }))).toContain("커스텀 CSS");
    expect(errorOf(doc([], { pageLayout: { type: "spiral" as never } }))).toContain("페이지 타입");
    expect(
      errorOf(doc([], { pageTabs: { mainLabel: "a", tabs: [{ id: "t", label: "x", items: [widget("a", { rotation: NaN })] }] } })),
    ).toContain("회전");
  });
});
