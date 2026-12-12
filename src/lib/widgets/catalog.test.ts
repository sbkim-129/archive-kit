import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WIDGET_TYPES } from "@/lib/layout/types";
import { WIDGET_CATALOG, WIDGET_LIST } from "./catalog";
import { defaultCoreItems } from "./default-layout";
import { LEGACY_WIDGET_TYPES, upgradeLegacyItem } from "./legacy";
import { PICKER_GROUPS } from "./picker-groups";

describe("위젯 목록(catalog)", () => {
  it("모든 위젯 타입에 이름·기본 크기·처음 설정이 있다", () => {
    expect(Object.keys(WIDGET_CATALOG).sort()).toEqual([...WIDGET_TYPES].sort());
    for (const type of WIDGET_TYPES) {
      const meta = WIDGET_CATALOG[type];
      expect(meta.type).toBe(type);
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.defaultSize.w).toBeGreaterThan(0);
      expect(meta.defaultSize.h).toBeGreaterThan(0);
      expect(typeof meta.defaultConfig).toBe("object");
      expect(meta.availableIn.length).toBeGreaterThan(0);
    }
    expect(WIDGET_LIST).toHaveLength(WIDGET_TYPES.length);
  });

  it("화면 부품을 값으로 불러오지 않는다(서버에서도 읽을 수 있어야 한다)", () => {
    // "use client" 파일의 값을 서버에서 읽으면 진짜 값 대신 참조 표시가 와서, 처음 기본 배치의 크기·설정이 비어 버린다.
    const source = readFileSync(join(process.cwd(), "src/lib/widgets/catalog.ts"), "utf8");
    const componentImports = source.split("\n").filter((line) => line.includes('from "@/components/'));
    expect(componentImports.length).toBeGreaterThan(0);
    for (const line of componentImports) expect(line.startsWith("import type ")).toBe(true);
  });

  it("처음 기본 배치는 크기와 설정이 채워진 새 위젯들이다(옛 위젯 없음)", () => {
    for (const scope of ["home", "pair"] as const) {
      const items = defaultCoreItems(scope);
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        expect(item.size.w).toBeGreaterThan(0);
        expect(item.size.h).toBeGreaterThan(0);
        expect(typeof item.config).toBe("object");
        expect(LEGACY_WIDGET_TYPES).not.toContain(item.widgetType);
        // 읽을 때 거치는 변환을 지나도 그대로여야 한다.
        expect(upgradeLegacyItem(item)).toBe(item);
      }
    }
    expect(defaultCoreItems("home").map((i) => i.widgetType)).toEqual(["homeIntro", "homePairList", "postList"]);
    expect(defaultCoreItems("pair").map((i) => i.widgetType)).toEqual(["pairProfile", "postList"]);
    expect(defaultCoreItems("post")).toEqual([]);
  });

  it("기본 배치는 예전 기본 위젯을 바꿔 읽은 것과 같은 설정이다", () => {
    const legacy = (id: string, widgetType: string, config: Record<string, unknown>) =>
      upgradeLegacyItem({ id, kind: "widget", widgetType, config, anchor: { mode: "page", xPercent: 0, yPx: 0 }, size: { w: 1, h: 1 }, rotation: 0, z: 1 } as never) as { config: unknown };
    const byId = Object.fromEntries([...defaultCoreItems("home"), ...defaultCoreItems("pair")].map((i) => [i.id, i.config]));
    expect(byId["core-home-recent-posts"]).toEqual(legacy("x", "homeRecentPosts", { template: "list", filter: { sortOrder: "desc", limit: 10 } }).config);
    expect(byId["core-pair-info"]).toEqual(legacy("x", "pairInfo", { hideFields: ["status"] }).config);
    expect(byId["core-pair-post-list"]).toEqual(legacy("x", "pairPostList", {}).config);
  });

  it("\"위젯 추가\" 묶음에 든 타입은 모두 실제로 있는 위젯이고, 목록의 위젯은 빠짐없이 묶음에 들어 있다", () => {
    const grouped = PICKER_GROUPS.flatMap((group) => [...group.main, ...group.more]);
    for (const type of grouped) expect(WIDGET_CATALOG[type]).toBeDefined();
    expect([...grouped].sort()).toEqual([...WIDGET_TYPES].sort());
  });

  it("합쳐져 없어진 옛 위젯은 목록에 없다", () => {
    for (const type of LEGACY_WIDGET_TYPES) expect(Object.keys(WIDGET_CATALOG)).not.toContain(type);
  });
});
