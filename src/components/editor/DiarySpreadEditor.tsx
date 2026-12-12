"use client";

import type { DiarySetting, LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { DiarySpread } from "@/components/canvas/DiarySpread";
import { SlotCellEditor } from "./SlotCellEditor";

/**
 * 편집 화면의 펼친 다이어리 한 장. 면의 칸은 누르면 선택, 빈 칸은 "선택한 위젯 넣기".
 * 자유 배치 판(CanvasStage) 안에 깔려서, 자유 층 위젯·스티커가 그 위에 올라간다. 책 밖은 방문자 화면에서 잘린다.
 */
export function DiarySpreadEditor({
  setting,
  tabId,
  pageNumbers,
  bySlot,
  widgetData,
  selectedIds,
  canInsertSelected,
  onSelect,
  onInsertSelected,
  onTakeOut,
  onUpdateItemConfig,
}: {
  setting: DiarySetting & { height: number; binding: NonNullable<DiarySetting["binding"]> };
  tabId: string;
  pageNumbers: [number, number];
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
      <DiarySpread
        setting={setting}
        tabId={tabId}
        height={setting.height}
        pageNumbers={pageNumbers}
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
        책 밖으로 나간 스티커·위젯은 방문자 화면에서 잘려 보여요.
      </p>
    </>
  );
}
