"use client";

import { useEffect, useState } from "react";
import type { LayoutItem, PageLayout, PageTabs, PageTabStyle } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { MAIN_TAB_ID, tabItems, tabList } from "@/lib/layout/page-tabs";
import {
  activeSidebar,
  freeItems,
  pageSlotItems,
  pageSlotItemsInOrder,
  mobileOrderedItems,
  sidebarItems,
  SIDEBAR_GAP,
} from "@/lib/layout/page-layout";
import { pageTypeOf } from "@/lib/layout/page-types";
import { LiveCanvas } from "./LiveCanvas";
import { PageTabBar } from "./PageTabBar";
import { SidebarColumn } from "./SidebarColumn";
import { PAGE_TYPE_VIEWS } from "./page-type-views";
import { useIsMobile } from "./use-is-mobile";

const HASH_PREFIX = "#tab-";

/**
 * 방문자 화면의 홈·페어 캔버스. 탭을 안 쓰면 LiveCanvas 그대로, 쓰면 탭 줄 + 고른 탭의 캔버스.
 * 고른 탭은 주소 끝(#tab-아이디)에 적어서, 링크를 공유하거나 새로고침해도 같은 탭이 열린다.
 * 2단 고정 영역을 켜면 옆에 고정 칸 줄이 붙는다(모든 탭 공통). 페이지 타입마다 다른 부분(칸 층, 판을 감싸는 틀,
 * 책처럼 넘기는 틀)은 등록부(page-type-views.tsx)에서 가져온다 — 이 파일은 타입 이름을 모른다.
 * 휴대폰에서는 탭 + 칸에 든 위젯을 그리드 맨 위에 쌓는다(docs/features/page-types.md).
 */
export function TabbedCanvas({
  items,
  pageTabs,
  pageLayout,
  variant,
  widgetData,
  windowTitle = "",
}: {
  items: LayoutItem[];
  pageTabs?: PageTabs;
  pageLayout?: PageLayout;
  variant: Exclude<PageTabStyle, "auto">;
  widgetData: WidgetDataContext;
  /** 한 화면 바탕화면 "창" 제목 줄에 적을 기본 글(사이트 이름·페어 이름). */
  windowTitle?: string;
}) {
  const tabs = tabList(pageTabs);
  const [activeId, setActiveId] = useState(MAIN_TAB_ID);
  const isMobile = useIsMobile();
  const sidebar = activeSidebar(pageLayout);
  const { SlotLayer, Screen, Shell } = PAGE_TYPE_VIEWS[pageTypeOf(pageLayout)];
  // 고정 영역 위젯은 첫 탭의 items에 들어 있고 모든 탭에 같이 보인다.
  const side = sidebarItems(items, sidebar);

  // 처음 열 때와 뒤로가기로 주소가 바뀔 때 주소의 탭을 따른다(서버에서 미리 만든 화면은 첫 탭).
  useEffect(() => {
    function syncFromHash() {
      const id = window.location.hash.startsWith(HASH_PREFIX) ? window.location.hash.slice(HASH_PREFIX.length) : "";
      setActiveId(tabs.some((t) => t.id === id) ? id : MAIN_TAB_ID);
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
    // 탭 목록은 페이지가 떠 있는 동안 안 바뀐다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 탭 하나의 판: 자유 층 아이템과 칸 층. 휴대폰이면 칸에 든 위젯을 그리드 맨 위에 쌓고 격자는 안 그린다. */
  function canvasFor(tabId: string, index = 0) {
    const tab = tabItems({ items, pageTabs }, tabId);
    const free = freeItems(tab, pageLayout, tabId);
    if (isMobile) {
      const slotted = [...side, ...pageSlotItemsInOrder(tab, pageLayout, tabId)];
      return (
        <LiveCanvas items={mobileOrderedItems(slotted, free)} layout="auto-grid-on-mobile" widgetData={widgetData} />
      );
    }
    const bySlot = pageSlotItems(tab, pageLayout, tabId);
    return (
      <LiveCanvas items={free} layout="auto-grid-on-mobile" widgetData={widgetData}>
        {SlotLayer && (
          <SlotLayer
            layout={pageLayout}
            tabId={tabId}
            tabIndex={index}
            items={tab}
            bySlot={bySlot}
            widgetData={widgetData}
            windowTitle={windowTitle}
          />
        )}
      </LiveCanvas>
    );
  }

  function select(id: string) {
    setActiveId(id);
    const url = id === MAIN_TAB_ID ? window.location.pathname + window.location.search : `${HASH_PREFIX}${id}`;
    window.history.replaceState(null, "", url);
  }

  // 타입이 판을 감싸는 틀을 정했으면(화면에 맞추기, 끌어서 둘러보기) 그 안에 담는다. 휴대폰은 늘 그대로.
  const screenFor = (tabId: string) =>
    Screen && !isMobile ? (
      <Screen layout={pageLayout} tabId={tabId}>
        {canvasFor(tabId)}
      </Screen>
    ) : (
      canvasFor(tabId)
    );

  const body =
    Shell && !isMobile ? (
      <Shell
        layout={pageLayout}
        tabs={tabs.length > 0 ? tabs : [{ id: MAIN_TAB_ID, label: pageTabs?.mainLabel ?? "" }]}
        activeId={activeId}
        onSelect={select}
        renderTab={(id, i) => canvasFor(id, i)}
      />
    ) : tabs.length === 0 ? (
      screenFor(MAIN_TAB_ID)
    ) : (
      <div className="flex flex-col gap-6">
        <PageTabBar tabs={tabs} activeId={activeId} onSelect={select} variant={variant} align={pageTabs?.align} />
        {/* 탭을 바꾸면 캔버스를 새로 그려서 위치 측정도 그 탭 기준으로 다시 한다. */}
        <div key={activeId}>{screenFor(activeId)}</div>
      </div>
    );

  if (!sidebar || isMobile) return body;
  return (
    <div
      className="pa-layout flex items-start"
      data-sidebar={sidebar.side}
      style={{ gap: SIDEBAR_GAP, flexDirection: sidebar.side === "right" ? "row-reverse" : "row" }}
    >
      <SidebarColumn sidebar={sidebar} items={side} widgetData={widgetData} />
      <div className="min-w-0 flex-1">{body}</div>
    </div>
  );
}
