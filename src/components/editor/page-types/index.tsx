"use client";

import type { ComponentType } from "react";
import type { PageLayout, PageType } from "@/lib/layout/types";
import { activeConstellation, constellationSize, groupStar, groupsOf } from "@/lib/layout/constellation";
import { ConstellationSettings } from "./ConstellationSettings";
import { DesktopSettings } from "./DesktopSettings";
import { DiarySettings } from "./DiarySettings";
import { EditorialSettings } from "./EditorialSettings";
import { ConstellationOverlay, DesktopOverlay, DiaryOverlay, EditorialOverlay } from "./overlays";
import type { PageTypeOverlayProps, PageTypeSettingsProps } from "./shared";

/**
 * 페이지 타입별 편집 화면 부품 등록부(리팩토링 R3). 편집기(PageEditor)와 "페이지 레이아웃" 칸(PageLayoutEditor)은
 * 타입 이름을 모르고 이 등록부만 본다. 계산 규칙은 src/lib/layout/page-types.ts, 방문자 화면 부품은
 * src/components/canvas/page-type-views.tsx.
 */
export interface PageTypeEditor {
  /** "페이지 레이아웃" 칸에서 이 타입을 골랐을 때 보이는 설정 묶음. */
  Settings?: ComponentType<PageTypeSettingsProps>;
  /** 미리보기 캔버스 위에 까는 칸 층(데스크톱 미리보기에서만). */
  Overlay?: ComponentType<PageTypeOverlayProps>;
  /**
   * 화면보다 넓은 판을 쓰는 타입만: 판 크기와 미니맵에 찍을 점. 있으면 편집 화면이 미리보기를 옆·아래로 스크롤하게 하고
   * 오른쪽 아래에 미니맵을 띄운다.
   */
  world?(layout: PageLayout | undefined, tabId: string): WideWorld | null;
}

export interface WideWorld {
  width: number;
  height: number;
  stars: { x: number; y: number; label: string }[];
}

export const PAGE_TYPE_EDITORS: Record<PageType, PageTypeEditor> = {
  scroll: {},
  editorial: { Settings: EditorialSettings, Overlay: EditorialOverlay },
  diary: { Settings: DiarySettings, Overlay: DiaryOverlay },
  desktop: { Settings: DesktopSettings, Overlay: DesktopOverlay },
  canvas: {
    Settings: ConstellationSettings,
    Overlay: ConstellationOverlay,
    world(layout, tabId) {
      const setting = activeConstellation(layout);
      if (!setting) return null;
      return {
        ...constellationSize(setting),
        stars: groupsOf(setting, tabId).map((g) => ({ ...groupStar(g), label: g.label })),
      };
    },
  },
};
