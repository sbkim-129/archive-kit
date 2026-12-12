import { describe, expect, it } from "vitest";
import { doc, widget } from "@/test/fixtures";
import type { LayoutItem, WidgetItem } from "@/lib/layout/types";
import { LEGACY_WIDGET_TYPES, upgradeLegacyItem, upgradeLegacyWidgets } from "./legacy";

const legacy = (type: string, config: Record<string, unknown> = {}) =>
  widget("x", { widgetType: type as never, config, rotation: 5, slot: "sidebar", slotOrder: 2 });
const up = (type: string, config: Record<string, unknown> = {}) => upgradeLegacyItem(legacy(type, config)) as WidgetItem;

describe("옛 위젯을 새 위젯으로 바꿔 읽기", () => {
  it("자리·크기·회전·칸·id는 그대로 두고 종류와 설정만 바꾼다", () => {
    const before = legacy("pairInfo", { hideFields: ["status"] });
    const after = upgradeLegacyItem(before) as WidgetItem;
    expect({ ...after, widgetType: undefined, config: undefined }).toEqual({ ...before, widgetType: undefined, config: undefined });
  });

  it("옛 위젯이 아니면(스티커 포함) 받은 그대로 돌려준다", () => {
    const text = widget("t");
    expect(upgradeLegacyItem(text)).toBe(text);
    const sticker = { id: "s", kind: "sticker", assetId: "a", anchor: { mode: "page", xPercent: 0, yPx: 0 }, size: { w: 1, h: 1 }, rotation: 0, z: 1 } as LayoutItem;
    expect(upgradeLegacyItem(sticker)).toBe(sticker);
  });

  it("페어 바로가기 → 페어 프로필(카드). 예전처럼 사진은 켠 것만 보이고, 누르면 이동한다", () => {
    expect(up("pairLink", { pairId: "p1", hideLabel: true, imageHidden: false, mediaLayout: "background" })).toMatchObject({
      widgetType: "pairProfile",
      config: { pairId: "p1", style: "card", hideLabel: true, imageHidden: false, mediaLayout: "background" },
    });
    expect(up("pairLink", { pairId: "p1" }).config).toEqual({ pairId: "p1", style: "card", imageHidden: true });
    // 카드 모양을 따로 고른 경우는 예전에도 사진이 기본으로 보였다 — 건드리지 않는다.
    expect(up("pairLink", { pairId: "p1", cardDesign: "ticket" }).config).toEqual({ pairId: "p1", cardDesign: "ticket", style: "card" });
  });

  it("페어 정보 → 페어 프로필. 모양을 그대로 옮기고 링크는 끈다", () => {
    expect(up("pairInfo", { hideFields: ["status"] }).config).toEqual({ hideFields: ["status"], style: "table", link: false });
    expect(up("pairInfo", { layout: "split", imageHidden: false, imageFrame: "none" }).config).toEqual({ imageHidden: false, imageFrame: "none", style: "split", link: false });
    expect(up("pairInfo", { layout: "tiles", pairId: "p2" })).toMatchObject({ widgetType: "pairProfile", config: { style: "tiles", pairId: "p2", link: false } });
  });

  it("프로필 → 페어 프로필(카드), 링크 없이", () => {
    expect(up("profile", { pairId: "p1", hideLabel: true, imageHidden: false, mediaLayout: "background" })).toMatchObject({
      widgetType: "pairProfile",
      config: { pairId: "p1", style: "card", link: false, imageHidden: false, mediaLayout: "background" },
    });
  });

  it("페어 글 목록 → 글 목록. 기본 모양은 종류 탭 목록", () => {
    expect(up("pairPostList", {})).toMatchObject({ widgetType: "postList", config: { pairScope: "", template: "kindTabs" } });
    expect(up("pairPostList", { pairId: "p2", template: "gallery", imageFit: "contain" }).config).toEqual({ pairScope: "p2", template: "gallery", imageFit: "contain" });
  });

  it("최근 기록 → 글 목록. 모든 페어, 제목 유지, 쓰이지 않던 limit은 버린다", () => {
    const filter = { limit: 6, pairIds: ["p1"], sortOrder: "desc" };
    expect(up("homeRecentPosts", { limit: 10, filter, template: "list", listDensity: "compact", hideLabel: false }).config).toEqual({
      filter, template: "list", listDensity: "compact", hideLabel: false, pairScope: "all", title: "최근 기록",
    });
    expect(up("homeRecentPosts", {}).config).toMatchObject({ template: "list", filter: { sortOrder: "desc", limit: 10 } });
  });

  it("폴라로이드(직접 넣은 사진) → 사진. 날짜 글씨는 캡션으로, 기울임 유지", () => {
    const after = up("polaroid", { mode: "manual", entries: [{ id: "e1", imageUrl: "u", date: "27.01.03" }, { id: "e2", imagePath: "p" }], hideBackground: true, tileWidthPercent: 45 });
    expect(after.widgetType).toBe("photo");
    expect(after.config).toEqual({
      hideBackground: true, entries: [{ id: "e1", imageUrl: "u", caption: "27.01.03" }, { id: "e2", imagePath: "p" }],
      frame: "polaroid", aspect: "square", imageFit: "cover", layout: "row", tileWidthPercent: 45, tilt: true,
    });
  });

  it("폴라로이드(글 커버 자동) → 글 목록의 폴라로이드 모양", () => {
    expect(up("polaroid", { filter: { tags: ["봄"] }, imageFit: "contain" })).toMatchObject({
      widgetType: "postList", config: { pairScope: "all", template: "polaroid", filter: { tags: ["봄"] }, imageFit: "contain" },
    });
  });

  it("바꾼 결과에는 옛 위젯이 남지 않고, 두 번 바꿔도 같다", () => {
    for (const type of LEGACY_WIDGET_TYPES) {
      const once = up(type, { mode: "manual" });
      expect(LEGACY_WIDGET_TYPES).not.toContain(once.widgetType);
      expect(upgradeLegacyItem(once)).toBe(once);
    }
  });

  it("문서 전체: 첫 탭과 나머지 탭을 모두 바꾸고, 바꿀 게 없으면 받은 문서 그대로", () => {
    const clean = doc([widget("a")], { pageTabs: { mainLabel: "첫", tabs: [{ id: "t2", label: "둘", items: [widget("b")] }] } });
    expect(upgradeLegacyWidgets(clean)).toBe(clean);
    const mixed = doc([legacy("pairInfo"), widget("a")], { pageTabs: { mainLabel: "첫", tabs: [{ id: "t2", label: "둘", items: [legacy("pairPostList")] }] } });
    const out = upgradeLegacyWidgets(mixed);
    expect((out.items[0] as WidgetItem).widgetType).toBe("pairProfile");
    expect(out.items[1]).toBe(mixed.items[1]);
    expect((out.pageTabs!.tabs[0].items[0] as WidgetItem).widgetType).toBe("postList");
    expect(out.theme).toBe(mixed.theme);
  });
});
