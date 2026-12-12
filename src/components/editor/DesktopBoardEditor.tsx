"use client";

import type { DesktopSetting, LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { DesktopBoard } from "@/components/canvas/DesktopBoard";
import { SlotCellEditor } from "./SlotCellEditor";

/**
 * 편집 화면의 한 화면 바탕화면 판. 아이콘 칸은 누르면 선택, 빈 칸은 "선택한 위젯 넣기".
 * 자유 배치 판(CanvasStage) 안에 깔려서, 자유 층 위젯·스티커가 그 위에 올라간다. 판 밖은 방문자 화면에서 잘린다.
 */
export function DesktopBoardEditor({
  setting,
  title,
  bySlot,
  widgetData,
  selectedIds,
  canInsertSelected,
  onSelect,
  onInsertSelected,
  onTakeOut,
  onUpdateItemConfig,
}: {
  setting: DesktopSetting;
  title: string;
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
    <>
      <DesktopBoard
        setting={setting}
        title={title}
        renderSlot={(slotId, label) => {
          const item = bySlot.get(slotId);
          return (
            <SlotCellEditor
              slotId={slotId}
              slotLabel={label}
              item={item}
              widgetData={widgetData}
              selected={Boolean(item && selectedIds.includes(item.id))}
              canInsertSelected={canInsertSelected}
              fixedHeight
              onSelect={onSelect}
              onInsertSelected={() => onInsertSelected(slotId)}
              onTakeOut={onTakeOut}
              onUpdateItemConfig={onUpdateItemConfig}
            />
          );
        }}
      />
      <p
        className="mt-2 text-center text-[11px]"
        style={{ color: "rgba(94,106,210,0.9)", fontFamily: "var(--font-ui)" }}
      >
        방문자 화면에서는 이 판이 화면에 딱 맞게 통째로 커지고 작아져요. 판 밖으로 나간 스티커·위젯은 잘려 보여요.
      </p>
    </>
  );
}
