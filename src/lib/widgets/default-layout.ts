import type { LayoutScope, WidgetItem, WidgetType } from "@/lib/layout/types";
import { WIDGET_CATALOG } from "./catalog";

/** 기본 배치용 위젯 하나. 크기·설정을 따로 주지 않으면 위젯 목록(catalog)의 기본값. */
function coreWidget(
  id: string,
  widgetType: WidgetType,
  yPx: number,
  order: number,
  z: number,
  custom: { size?: { w: number; h: number }; config?: Record<string, unknown> } = {},
): WidgetItem {
  const def = WIDGET_CATALOG[widgetType];
  return {
    id,
    kind: "widget",
    widgetType,
    anchor: { mode: "page", xPercent: 0, yPx },
    size: custom.size ?? def.defaultSize,
    rotation: 0,
    z,
    mobile: { span: 2, order },
    config: custom.config ?? { ...def.defaultConfig },
  };
}

/**
 * 홈·페어를 처음 꾸밀 때(저장된 게 하나도 없을 때) 보여줄 기본 배치.
 * "꾸미기 전 기본 상태"(DEV-SPEC 6장)와 똑같은 자리·순서로 놓는다. 관리자가 저장하는 순간부터는
 * 이 함수가 아니라 저장된 items가 그대로 쓰인다.
 * 크기와 설정을 직접 적은 위젯은 예전 기본 위젯(최근 기록·페어 정보·페어 글 목록)과 같은 모습이 되게 맞춘 것이다.
 */
export function defaultCoreItems(scope: LayoutScope): WidgetItem[] {
  if (scope === "home") {
    return [
      coreWidget("core-home-intro", "homeIntro", 0, 0, 1),
      coreWidget("core-home-pair-list", "homePairList", 110, 1, 2),
      // 최근 기록: 모든 페어의 글에서 최근 10개를 리스트로.
      coreWidget("core-home-recent-posts", "postList", 470, 2, 3, {
        size: { w: 1040, h: 400 },
        config: { pairScope: "all", template: "list", filter: { sortOrder: "desc", limit: 10 }, title: "최근 기록" },
      }),
    ];
  }
  if (scope === "pair") {
    return [
      // 페어 정보: 노션 값만 보여주는 표("상태"는 숨김), 눌러도 이동하지 않는다.
      coreWidget("core-pair-info", "pairProfile", 0, 0, 1, {
        size: { w: 1040, h: 280 },
        config: { hideFields: ["status"], style: "table", link: false },
      }),
      // 이 페어의 글 목록: 종류 탭으로 걸러 보는 목록.
      coreWidget("core-pair-post-list", "postList", 260, 1, 2, {
        size: { w: 1040, h: 480 },
        config: { pairScope: "", template: "kindTabs" },
      }),
    ];
  }
  return [];
}
