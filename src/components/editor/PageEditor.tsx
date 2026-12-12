"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import type { SyncedPair, SyncedPostSummary } from "@/lib/notion/types";
import type { LayoutDocument, MyLayoutTemplate } from "@/lib/layout/types";
import { mergeThemes } from "@/lib/layout/merge-theme";
import { defaultCoreItems } from "@/lib/widgets/default-layout";
import { Toolbar } from "@/components/editor/Toolbar";
import { RightPanel, type Tab } from "@/components/editor/RightPanel";
import { EditorError, EditorHint, PreviewModeToggle, ResetToDefaultBar } from "@/components/editor/EditorChrome";
import { useEditorSession } from "@/components/editor/use-editor-session";
import { ThemeTab } from "@/components/editor/ThemeTab";
import { StickerTab, type AssetRef } from "@/components/editor/StickerTab";
import { CanvasStage } from "@/components/canvas/CanvasStage";
import { PageLayoutEditor } from "@/components/editor/PageLayoutEditor";
import { SidebarSlotsEditor } from "@/components/editor/SidebarSlotsEditor";
import { SlotControls } from "@/components/editor/SlotControls";
import { useSlotEditing } from "@/components/editor/use-slot-editing";
import { PAGE_TYPE_EDITORS } from "@/components/editor/page-types";
import { isGroupSlot } from "@/lib/layout/constellation";
import { pageTypeInfo } from "@/lib/layout/page-types";
import { PAGE_CONTENT_WIDTH, SIDEBAR_GAP, isSlotted, slotLabel } from "@/lib/layout/page-layout";
import { useHistory } from "@/components/editor/useHistory";
import { MAIN_TAB_ID, applyTabView, resolveTabStyle, tabList, viewOfTab } from "@/lib/layout/page-tabs";
import { themeCssVars } from "@/lib/layout/theme-vars";
import { PageTabsEditor } from "@/components/editor/PageTabsEditor";
import { PageTabBar } from "@/components/canvas/PageTabBar";
import { SlotDragProvider } from "@/components/editor/slot-drag";
import { SlotBulkBar } from "@/components/editor/SlotBulkBar";
import { useMyTemplates } from "@/components/editor/MyTemplateBar";
import { WorldMinimap, ZoomBox, ZoomControls } from "@/components/editor/EditorZoom";
import { ToolRoot } from "@/components/tool";

/** 어느 페이지를 편집하는지. 홈과 페어의 차이는 이 값들뿐이다. */
export interface PageEditorTarget {
  scope: "home" | "pair";
  /** 페어의 노션 ID. 홈은 빈 값. */
  targetId: string;
  /** 위 툴바 제목. 한 화면 바탕화면 "창" 제목 줄의 기본 글로도 쓴다. */
  title: string;
  /** 저장할 때 꾸미기 줄에 붙는 관리용 이름. */
  saveName: string;
  /** 편집을 마치고 돌아갈 주소. */
  exitHref: string;
  themeEditorHref: string;
  /** 탭을 처음 나눌 때 첫 탭의 이름. */
  defaultMainLabel: string;
}

interface PageEditorProps {
  target: PageEditorTarget;
  /** 안내문 아래에 더 보일 것(페어의 "페어 주소" 칸). */
  headerExtra?: ReactNode;
  /** "내 템플릿"(직접 짠 칸 모양). */
  layoutTemplates: MyLayoutTemplate[];
  allPairs: SyncedPair[];
  allPosts: SyncedPostSummary[];
  initialLayout: LayoutDocument;
  assets: AssetRef[];
}

const TABS: { id: Tab; label: string }[] = [
  { id: "sticker", label: "스티커·위젯" },
  { id: "theme", label: "테마" },
];

/**
 * 홈·페어 편집 화면(리팩토링 R2에서 HomeEditor·PairEditor를 하나로 합침). 어느 페이지인지는 target으로 받는다.
 * 선택·저장·복사 같은 공통 동작은 useEditorSession, 칸 넣기·꺼내기는 useSlotEditing이 맡는다.
 * 페이지 타입마다 다른 부분(칸 층, 넓은 판)은 편집 등록부(page-types/)에서 가져온다 — 이 파일은 타입 이름을 모른다.
 */
export function PageEditor({
  target,
  headerExtra,
  allPairs,
  allPosts,
  initialLayout,
  assets: initialAssets,
  layoutTemplates,
}: PageEditorProps) {
  const history = useHistory<LayoutDocument>(initialLayout);
  const myTemplates = useMyTemplates(layoutTemplates);
  const fullDoc = history.current;
  // 탭을 나눴으면 지금 고른 탭의 스티커·위젯만 편집한다. doc은 그 탭의 항목을 items 자리에 넣은 "보기용" 문서.
  const [activeTabId, setActiveTabId] = useState(MAIN_TAB_ID);
  const pageTabList = tabList(fullDoc.pageTabs);
  // 되돌리기 등으로 고른 탭이 사라졌으면 첫 탭으로.
  const currentTabId = pageTabList.some((t) => t.id === activeTabId) ? activeTabId : MAIN_TAB_ID;
  const doc = viewOfTab(fullDoc, currentTabId);
  const setHistory = history.set;
  const setDoc = useCallback(
    (next: LayoutDocument | ((d: LayoutDocument) => LayoutDocument)) =>
      setHistory((full) =>
        applyTabView(full, currentTabId, typeof next === "function" ? next(viewOfTab(full, currentTabId)) : next),
      ),
    [setHistory, currentTabId],
  );
  const mergedTheme = mergeThemes(fullDoc.theme);
  const widgetData = {
    pairs: allPairs,
    posts: allPosts,
    admin: true,
    ...(target.scope === "pair" ? { currentPairId: target.targetId } : {}),
  };

  const session = useEditorSession({
    doc,
    setDoc,
    save: {
      scope: target.scope,
      targetId: target.targetId,
      name: target.saveName,
      fullDoc,
      markSaved: history.markSaved,
    },
    pageKey: target.scope === "home" ? "home" : `pair:${target.targetId}`,
    initialAssets,
  });
  const { activeTab, setActiveTab, previewMode, setPreviewMode, selectedIds, setSelectedIds, selectedId, setSelectedId, selected } =
    session;
  // 칸(2단 고정 영역·에디토리얼 지면, docs/features/page-types.md): 캔버스에는 칸에 든 위젯을 뺀 문서를 넘긴다.
  const slots = useSlotEditing({
    fullDoc,
    doc,
    currentTabId,
    previewMode,
    selectedId,
    setFull: setHistory,
    setDoc,
  });
  // 빈 칸의 "+ 위젯 추가"로 새 위젯을 기다리는 칸(오른쪽 위젯 목록에서 고르면 그 칸에 바로 들어간다).
  const [addTarget, setAddTarget] = useState<string | null>(null);
  const addTargets = previewMode === "desktop" ? slots.slotOptions.filter((o) => !o.occupied) : [];
  const selectedSlotted = Boolean(selected && isSlotted(selected, fullDoc.pageLayout, currentTabId));
  const typeInfo = pageTypeInfo(fullDoc.pageLayout);
  const { Overlay, world: worldOf } = PAGE_TYPE_EDITORS[typeInfo.id];
  // 화면보다 넓은 판을 쓰는 타입(별자리 캔버스)은 편집 화면을 옆으로 스크롤해 꾸민다.
  const world = worldOf?.(fullDoc.pageLayout, currentTabId) ?? null;
  const worldWidth = world ? world.width : null;
  const showSidebar = Boolean(slots.sidebar) && previewMode === "desktop";
  // 편집 화면 확대·축소(저장되는 배치와 상관없음). 모바일 미리보기는 늘 100%.
  const [zoom, setZoom] = useState(1);
  const viewZoom = previewMode === "mobile" ? 1 : zoom;
  const scrollRef = useRef<HTMLDivElement>(null);
  const fullWidth =
    (worldWidth ?? PAGE_CONTENT_WIDTH) + 48 + (showSidebar && slots.sidebar ? slots.sidebar.width + SIDEBAR_GAP : 0);

  /** 캔버스에서 고르면 "넣을 곳"으로 기다리던 칸은 취소한다. */
  function handleCanvasSelect(id: string | null, shiftKey?: boolean) {
    setAddTarget(null);
    session.selectOnCanvas(id, shiftKey);
  }

  function selectPageTab(id: string) {
    setAddTarget(null);
    setActiveTabId(id);
    setSelectedIds([]);
  }

  function handleResetToDefault() {
    setHistory({ theme: {}, items: defaultCoreItems(target.scope), blockSettings: {} });
    setActiveTabId(MAIN_TAB_ID);
    setSelectedId(null);
  }

  return (
    <SlotDragProvider
      hasSlots={previewMode === "desktop" && slots.slotOptions.length > 0}
      addTarget={addTarget}
      onRequestAdd={(slot) => {
        setSelectedIds([]);
        setAddTarget(slot);
        setActiveTab("sticker");
      }}
      onDrop={(id, dropTarget) => {
        slots.place(id, dropTarget);
        setSelectedIds([id]);
        setActiveTab("sticker");
      }}
    >
    <ToolRoot className="flex h-screen flex-col">
      <Toolbar
        title={target.title}
        dirtyCount={history.dirtyCount}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        saving={session.saving}
        onUndo={history.undo}
        onRedo={history.redo}
        onSave={session.handleSave}
        exitHref={target.exitHref}
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
          <EditorHint />
          <EditorError message={session.error} />

          {headerExtra}

          <PageTabsEditor
            pageTabs={fullDoc.pageTabs}
            activeTabId={currentTabId}
            defaultMainLabel={target.defaultMainLabel}
            onSelectTab={selectPageTab}
            noun={typeInfo.tabNoun}
            onChange={(pageTabs, focusTabId) => {
              setHistory((full) => ({ ...full, pageTabs }));
              if (focusTabId) selectPageTab(focusTabId);
            }}
          />

          <PageLayoutEditor
            pageLayout={fullDoc.pageLayout}
            onChange={(pageLayout) => setHistory((full) => ({ ...full, pageLayout }))}
            currentTabId={currentTabId}
            currentTabLabel={pageTabList.find((t) => t.id === currentTabId)?.label ?? ""}
            myTemplates={myTemplates}
          />

          <div className="relative flex flex-1 flex-col gap-4 rounded-2xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-6">
            <div className="flex items-center justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">미리보기</span>
                {previewMode === "desktop" && (
                  <SlotBulkBar
                    fillable={slots.fillable}
                    pageSlotted={slots.pageSlotted}
                    onAutoFill={slots.autoFill}
                    onEmpty={slots.emptyAll}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {previewMode === "desktop" && (
                  <ZoomControls zoom={zoom} onZoom={setZoom} scrollRef={scrollRef} contentWidth={fullWidth} />
                )}
                <PreviewModeToggle mode={previewMode} onChange={setPreviewMode} />
              </div>
            </div>

            <div
              ref={scrollRef}
              className="flex-grow overflow-auto rounded-xl bg-[var(--tool-surface-1)] p-6"
              // 넓은 판은 미리보기 칸을 화면 높이에 맞춰 두고 안에서 사방으로 스크롤한다(미니맵으로 이동).
              style={worldWidth && previewMode === "desktop" ? { height: "calc(100vh - 140px)", minHeight: 420 } : undefined}
              onMouseDown={() => setSelectedId(null)}
            >
              <ZoomBox zoom={viewZoom}>
              <div onMouseDown={(e) => e.stopPropagation()}>
                {pageTabList.length > 0 && (
                  // 방문자 화면처럼 캔버스 위에 테마를 입힌 탭 줄을 보여준다. 눌러서 편집할 탭을 바꿀 수도 있다.
                  <div className="px-6 pt-6">
                    <div
                      className="content-surface mx-auto rounded-xl px-6 py-4"
                      style={{ maxWidth: previewMode === "mobile" ? 390 : 1040, ...themeCssVars(mergedTheme) }}
                    >
                      <PageTabBar
                        tabs={pageTabList}
                        activeId={currentTabId}
                        onSelect={selectPageTab}
                        variant={resolveTabStyle(fullDoc.pageTabs?.style, mergedTheme)}
                        align={fullDoc.pageTabs?.align}
                      />
                    </div>
                  </div>
                )}
                <div
                  className="flex items-start"
                  style={
                    showSidebar && slots.sidebar
                      ? {
                          gap: SIDEBAR_GAP,
                          flexDirection: slots.sidebar.side === "right" ? "row-reverse" : "row",
                          // 방문자 화면처럼 자유 배치 판이 1040px을 유지하게(좁으면 옆으로 스크롤).
                          minWidth: slots.sidebar.width + SIDEBAR_GAP + PAGE_CONTENT_WIDTH + 48,
                        }
                      : undefined
                  }
                >
                  {showSidebar && slots.sidebar && (
                    <SidebarSlotsEditor
                      sidebar={slots.sidebar}
                      items={slots.side}
                      mergedTheme={mergedTheme}
                      widgetData={widgetData}
                      selectedIds={selectedIds}
                      editable={slots.onMainTab}
                      canInsertSelected={slots.selectedIsFree}
                      onSelect={handleCanvasSelect}
                      onMove={slots.move}
                      onTakeOut={slots.takeOut}
                      onInsertSelected={() => selectedId && slots.insert(selectedId, "sidebar")}
                      onUpdateItemConfig={slots.updateConfig}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                <CanvasStage
                  doc={slots.canvasDoc}
                  mergedTheme={mergedTheme}
                  previewMode={previewMode}
                  mobileMode="grid"
                  maxWidth={worldWidth ?? 1040}
                  minWidth={worldWidth ?? undefined}
                  selectedId={selectedId}
                  selectedIds={selectedIds}
                  onSelect={handleCanvasSelect}
                  {...session.canvasHandlers}
                  widgetData={widgetData}
                >
                  {Overlay && previewMode === "desktop" && (
                    <Overlay
                      pageLayout={fullDoc.pageLayout}
                      onLayoutChange={(update) => setHistory((full) => ({ ...full, pageLayout: update(full.pageLayout) }))}
                      currentTabId={currentTabId}
                      tabIndex={Math.max(0, pageTabList.findIndex((t) => t.id === currentTabId))}
                      items={doc.items}
                      slots={slots}
                      widgetData={widgetData}
                      selectedId={selectedId}
                      selectedIds={selectedIds}
                      onSelect={handleCanvasSelect}
                      windowTitle={target.title}
                    />
                  )}
                </CanvasStage>
                  </div>
                </div>
              </div>
              </ZoomBox>
            </div>
            {world && previewMode === "desktop" && (
              <WorldMinimap
                scrollRef={scrollRef}
                worldWidth={world.width}
                worldHeight={world.height}
                zoom={viewZoom}
                stars={world.stars}
                boxes={slots.canvasDoc.items.map((it) => ({
                  x: it.anchor.mode === "page" ? (it.anchor.xPercent / 100) * world.width : 0,
                  y: it.anchor.mode === "page" ? it.anchor.yPx : 0,
                  w: it.size.w,
                  h: it.size.h,
                }))}
              />
            )}
          </div>
        </div>

        <RightPanel active={activeTab} onChange={setActiveTab} tabs={TABS}>
          {activeTab === "theme" && (
            <ThemeTab
              theme={doc.theme}
              themeEditorHref={target.themeEditorHref}
              onChange={(theme) => setDoc((d) => ({ ...d, theme }))}
            />
          )}
          {activeTab === "sticker" && (
            <StickerTab
              {...session.stickerTabProps}
              scope={target.scope}
              widgetData={widgetData}
              showMobileGridControls
              hidePlacement={selectedSlotted && !isGroupSlot(selected?.slot)}
              slotControls={
                selected && (
                  <SlotControls
                    key={selected.id}
                    item={selected}
                    slotLabel={selectedSlotted ? slotLabel(fullDoc.pageLayout, selected.slot, currentTabId) : null}
                    options={slots.slotOptions}
                    onInsert={(slotId) => slots.insert(selected.id, slotId)}
                    onTakeOut={() => slots.takeOut(selected.id)}
                    onHeight={(h) => slots.setHeight(selected.id, h)}
                    onWidth={(w) => slots.setWidth(selected.id, w)}
                    onFit={(fit) => slots.setFit(selected.id, fit)}
                  />
                )
              }
              addTargets={addTargets}
              addTarget={addTarget}
              onChangeAddTarget={setAddTarget}
              onAddWidget={(widgetType) => {
                if (addTarget && addTargets.some((t) => t.id === addTarget)) {
                  const id = slots.addInto(addTarget, widgetType);
                  setAddTarget(null);
                  setSelectedId(id);
                  return;
                }
                session.addFreeWidget(widgetType);
              }}
            />
          )}
        </RightPanel>
      </div>

      <ResetToDefaultBar onReset={handleResetToDefault} />
      {slots.notice && (
        <div
          key={slots.noticeKey}
          role="status"
          className="pointer-events-none fixed bottom-14 left-1/2 z-[10000] -translate-x-1/2 rounded-full border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] px-4 py-2 text-xs text-[var(--tool-ink)] shadow-lg"
        >
          {slots.notice}
        </div>
      )}
    </ToolRoot>
    </SlotDragProvider>
  );
}
