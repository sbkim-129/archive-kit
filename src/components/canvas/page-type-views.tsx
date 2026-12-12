"use client";

import type { ComponentType, ReactNode } from "react";
import type { LayoutItem, PageLayout, PageType } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { activeEditorial } from "@/lib/layout/editorial";
import { activeDiary } from "@/lib/layout/diary";
import { activeDesktop, desktopHeight } from "@/lib/layout/desktop";
import {
  activeConstellation,
  constellationSize,
  groupItems,
  groupItemSize,
  groupStar,
  groupsOf,
} from "@/lib/layout/constellation";
import { SlotItem } from "./SidebarColumn";
import { EditorialGrid } from "./EditorialGrid";
import { DiarySpread } from "./DiarySpread";
import { DiaryBook } from "./DiaryBook";
import { DesktopBoard } from "./DesktopBoard";
import { DesktopScreen } from "./DesktopScreen";
import { ConstellationWorld, GroupGrid } from "./ConstellationWorld";
import { ConstellationView } from "./ConstellationView";

/**
 * 페이지 타입별 방문자 화면 부품 등록부(리팩토링 R3). TabbedCanvas는 타입 이름을 모르고 이 등록부만 본다.
 * 계산 규칙(칸 목록 등)은 src/lib/layout/page-types.ts, 편집 화면 부품은 src/components/editor/page-types/.
 */

/** 칸 층: 자유 배치 아래에 까는 칸 격자(탭 하나 몫). */
export interface SlotLayerProps {
  layout: PageLayout | undefined;
  tabId: string;
  /** 몇 번째 탭(장)인지(0부터). 다이어리 쪽 번호에 쓴다. */
  tabIndex: number;
  /** 이 탭의 아이템 전부. */
  items: LayoutItem[];
  /** 칸 이름 → 그 칸의 아이템(칸 하나에 하나). */
  bySlot: Map<string, LayoutItem>;
  widgetData: WidgetDataContext;
  /** 한 화면 바탕화면 "창" 제목 줄 기본 글. */
  windowTitle: string;
}

/** 탭 하나의 판을 감싸는 틀(화면에 맞춰 키우기, 끌어서 둘러보기 등). */
export interface ScreenProps {
  layout: PageLayout | undefined;
  tabId: string;
  children: ReactNode;
}

/** 탭 줄 대신 페이지 전체를 감싸는 틀(책처럼 넘겨 보기). */
export interface ShellProps {
  layout: PageLayout | undefined;
  tabs: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
  renderTab: (tabId: string, index: number) => ReactNode;
}

export interface PageTypeView {
  SlotLayer?: ComponentType<SlotLayerProps>;
  /** 데스크톱 화면에서만 쓴다(휴대폰은 늘 2칸 그리드). */
  Screen?: ComponentType<ScreenProps>;
  /** 데스크톱 화면에서만 쓴다. 있으면 탭 줄을 그리지 않고 이 틀이 탭을 넘긴다. */
  Shell?: ComponentType<ShellProps>;
}

function EditorialLayer({ layout, bySlot, widgetData }: SlotLayerProps) {
  const setting = activeEditorial(layout);
  if (!setting) return null;
  return (
    <EditorialGrid
      setting={setting}
      renderSlot={(slot) => {
        const item = bySlot.get(slot.id);
        return item ? <SlotItem item={item} widgetData={widgetData} sizing="grow" /> : null;
      }}
    />
  );
}

function DiaryLayer({ layout, tabId, tabIndex, bySlot, widgetData }: SlotLayerProps) {
  const setting = activeDiary(layout);
  if (!setting) return null;
  return (
    <DiarySpread
      setting={setting}
      tabId={tabId}
      height={setting.height}
      pageNumbers={[tabIndex * 2 + 1, tabIndex * 2 + 2]}
      renderSlot={(slotId) => {
        const item = bySlot.get(slotId);
        // 면의 칸 높이는 책이 정한다 — 위젯 높이 대신 칸을 꽉 채운다.
        return item ? <SlotItem item={item} widgetData={widgetData} sizing="full" /> : null;
      }}
    />
  );
}

function DiaryShell({ layout, tabs, activeId, onSelect, renderTab }: ShellProps) {
  const setting = activeDiary(layout);
  if (!setting) return null;
  return (
    <DiaryBook
      spreads={tabs}
      activeId={activeId}
      onSelect={onSelect}
      height={setting.height}
      flip={setting.flip}
      indexTabs={setting.indexTabs}
      renderSpread={renderTab}
    />
  );
}

function DesktopLayer({ layout, bySlot, widgetData, windowTitle }: SlotLayerProps) {
  const setting = activeDesktop(layout);
  if (!setting) return null;
  return (
    <DesktopBoard
      setting={setting}
      title={setting.title || windowTitle}
      renderSlot={(slotId) => {
        const item = bySlot.get(slotId);
        return item ? <SlotItem item={item} widgetData={widgetData} sizing="full" /> : null;
      }}
    />
  );
}

/** 탭마다 판 하나를 화면에 맞춰 띄운다. */
function DesktopScreenFrame({ layout, children }: ScreenProps) {
  const setting = activeDesktop(layout);
  if (!setting) return <>{children}</>;
  return <DesktopScreen height={desktopHeight(setting.aspect)}>{children}</DesktopScreen>;
}

function ConstellationLayer({ layout, tabId, items, widgetData }: SlotLayerProps) {
  const setting = activeConstellation(layout);
  if (!setting) return null;
  return (
    <ConstellationWorld
      setting={setting}
      groups={groupsOf(setting, tabId)}
      renderGroup={(group) => (
        <GroupGrid group={group}>
          {(groupItems(items, groupsOf(setting, tabId)).get(group.id) ?? []).map((item) => (
            <SlotItem
              key={item.id}
              item={item}
              widgetData={widgetData}
              sizing="fixed"
              style={groupItemSize(group, item)}
            />
          ))}
        </GroupGrid>
      )}
    />
  );
}

/** 넓은 판을 끌어서 둘러보는 창에 담는다. 처음 자리는 첫 그룹 근처. */
function ConstellationScreen({ layout, tabId, children }: ScreenProps) {
  const setting = activeConstellation(layout);
  if (!setting) return <>{children}</>;
  const size = constellationSize(setting);
  const first = groupsOf(setting, tabId)[0];
  const start = first ? groupStar(first) : { x: size.width / 2, y: size.height / 2 };
  return (
    <ConstellationView width={size.width} height={size.height} start={{ x: start.x + 200, y: start.y + 160 }}>
      {children}
    </ConstellationView>
  );
}

export const PAGE_TYPE_VIEWS: Record<PageType, PageTypeView> = {
  scroll: {},
  editorial: { SlotLayer: EditorialLayer },
  diary: { SlotLayer: DiaryLayer, Shell: DiaryShell },
  desktop: { SlotLayer: DesktopLayer, Screen: DesktopScreenFrame },
  canvas: { SlotLayer: ConstellationLayer, Screen: ConstellationScreen },
};
