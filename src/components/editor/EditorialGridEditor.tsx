"use client";

import type { EditorialSetting, LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { EditorialGrid } from "@/components/canvas/EditorialGrid";
import { SlotCellEditor } from "./SlotCellEditor";

/**
 * 편집 화면의 에디토리얼 지면. 칸을 누르면 그 위젯을 선택하고, 빈 칸은 "선택한 위젯 넣기" 자리.
 * 자유 배치 판(CanvasStage) 안에 깔려서, 자유 층 위젯·스티커가 그 위에 올라간다.
 */
export function EditorialGridEditor({
  setting,
  bySlot,
  widgetData,
  selectedIds,
  canInsertSelected,
  onSelect,
  onInsertSelected,
  onTakeOut,
  onUpdateItemConfig,
}: {
  setting: EditorialSetting;
  bySlot: Map<string, LayoutItem>;
  widgetData: WidgetDataContext;
  selectedIds: string[];
  canInsertSelected: boolean;
  onSelect: (id: string, shiftKey: boolean) => void;
  onInsertSelected: (slotId: string) => void;
  onTakeOut: (id: string) => void;
  onUpdateItemConfig: (id: string, config: Record<string, unknown>) => void;
}) {
  return (
    <EditorialGrid
      setting={setting}
      renderSlot={(slot) => {
        const item = bySlot.get(slot.id);
        return (
          <SlotCellEditor
            slotId={slot.id}
            slotLabel={slot.label}
            item={item}
            widgetData={widgetData}
            selected={Boolean(item && selectedIds.includes(item.id))}
            canInsertSelected={canInsertSelected}
            onSelect={onSelect}
            onInsertSelected={() => onInsertSelected(slot.id)}
            onTakeOut={onTakeOut}
            onUpdateItemConfig={onUpdateItemConfig}
          />
        );
      }}
    />
  );
}
