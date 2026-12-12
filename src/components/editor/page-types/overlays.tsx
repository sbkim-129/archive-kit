"use client";

import { activeEditorial } from "@/lib/layout/editorial";
import { activeDiary } from "@/lib/layout/diary";
import { activeDesktop } from "@/lib/layout/desktop";
import { activeConstellation, groupItems, groupsOf } from "@/lib/layout/constellation";
import { EditorialGridEditor } from "../EditorialGridEditor";
import { DiarySpreadEditor } from "../DiarySpreadEditor";
import { DesktopBoardEditor } from "../DesktopBoardEditor";
import { ConstellationWorldEditor } from "../ConstellationWorldEditor";
import type { PageTypeOverlayProps } from "./shared";

/**
 * 미리보기 캔버스 위에 까는 타입별 칸 층(편집용). 편집기(PageEditor)가 넘겨주는 공통 재료(PageTypeOverlayProps)를
 * 각 타입의 편집 부품이 받는 모양으로 이어 준다.
 */

export function EditorialOverlay({ pageLayout, slots, widgetData, selectedId, selectedIds, onSelect }: PageTypeOverlayProps) {
  const setting = activeEditorial(pageLayout);
  if (!setting) return null;
  return (
    <EditorialGridEditor
      setting={setting}
      bySlot={slots.bySlot}
      widgetData={widgetData}
      selectedIds={selectedIds}
      canInsertSelected={slots.selectedIsFree}
      onSelect={onSelect}
      onInsertSelected={(slotId) => selectedId && slots.insert(selectedId, slotId)}
      onTakeOut={slots.takeOut}
      onUpdateItemConfig={slots.updateConfig}
    />
  );
}

export function ConstellationOverlay({
  pageLayout,
  onLayoutChange,
  currentTabId,
  items,
  slots,
  widgetData,
  selectedId,
  selectedIds,
  onSelect,
}: PageTypeOverlayProps) {
  const setting = activeConstellation(pageLayout);
  if (!setting) return null;
  const groups = groupsOf(setting, currentTabId);
  return (
    <ConstellationWorldEditor
      setting={setting}
      groups={groups}
      itemsByGroup={groupItems(items, groups)}
      widgetData={widgetData}
      selectedIds={selectedIds}
      canInsertSelected={slots.selectedIsFree}
      onSelect={onSelect}
      onInsertSelected={(groupId) => selectedId && slots.insert(selectedId, `g:${groupId}`)}
      onTakeOut={slots.takeOut}
      onMove={slots.move}
      onMoveGroup={(groupId, x, y) =>
        onLayoutChange((layout) => ({
          ...layout,
          canvas: {
            ...layout?.canvas,
            groups: (layout?.canvas?.groups ?? []).map((g) => (g.id === groupId ? { ...g, x, y } : g)),
          },
        }))
      }
      onUpdateItemConfig={slots.updateConfig}
    />
  );
}

export function DesktopOverlay({
  pageLayout,
  slots,
  widgetData,
  selectedId,
  selectedIds,
  onSelect,
  windowTitle,
}: PageTypeOverlayProps) {
  const setting = activeDesktop(pageLayout);
  if (!setting) return null;
  return (
    <DesktopBoardEditor
      setting={setting}
      title={setting.title || windowTitle}
      bySlot={slots.bySlot}
      widgetData={widgetData}
      selectedIds={selectedIds}
      canInsertSelected={slots.selectedIsFree}
      onSelect={onSelect}
      onInsertSelected={(slotId) => selectedId && slots.insert(selectedId, slotId)}
      onTakeOut={slots.takeOut}
      onUpdateItemConfig={slots.updateConfig}
    />
  );
}

export function DiaryOverlay({
  pageLayout,
  currentTabId,
  tabIndex,
  slots,
  widgetData,
  selectedId,
  selectedIds,
  onSelect,
}: PageTypeOverlayProps) {
  const setting = activeDiary(pageLayout);
  if (!setting) return null;
  return (
    <DiarySpreadEditor
      setting={setting}
      tabId={currentTabId}
      pageNumbers={[tabIndex * 2 + 1, tabIndex * 2 + 2]}
      bySlot={slots.bySlot}
      widgetData={widgetData}
      selectedIds={selectedIds}
      canInsertSelected={slots.selectedIsFree}
      onSelect={onSelect}
      onInsertSelected={(slotId) => selectedId && slots.insert(selectedId, slotId)}
      onTakeOut={slots.takeOut}
      onUpdateItemConfig={slots.updateConfig}
    />
  );
}
