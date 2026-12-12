"use client";

import type { LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { SlotItem } from "@/components/canvas/SidebarColumn";
import { dropAttrs, useDropOver, useSlotDrag } from "./slot-drag";
import { Button } from "@/components/tool";
/** 끄는 중 놓을 칸 강조(빈 칸·찬 칸 공통). */
export const DROP_GLOW = "0 0 0 3px var(--tool-primary), 0 0 24px rgba(94,106,210,0.55)";

/**
 * 편집 화면의 칸 하나(에디토리얼 지면·다이어리 면·바탕화면 아이콘 칸 공통).
 * 찬 칸: 누르면 그 위젯 선택 + 꺼내기, 끌면 다른 칸·빈 곳으로 옮긴다(찬 칸에 놓으면 자리 바꾸기).
 * 빈 칸: 위젯을 끌어다 놓거나, 캔버스에서 고른 위젯을 "선택한 위젯 넣기", 아무것도 안 골랐으면 "+ 위젯 추가"로 새로 만든다.
 * fixedHeight: 다이어리처럼 칸 높이를 판이 정하면 위젯 높이 대신 칸을 꽉 채운다.
 */
export function SlotCellEditor({
  slotId,
  slotLabel,
  item,
  widgetData,
  selected,
  canInsertSelected,
  fixedHeight = false,
  onSelect,
  onInsertSelected,
  onTakeOut,
  onUpdateItemConfig,
}: {
  slotId: string;
  slotLabel: string;
  item: LayoutItem | undefined;
  widgetData: WidgetDataContext;
  selected: boolean;
  canInsertSelected: boolean;
  fixedHeight?: boolean;
  onSelect: (id: string, shiftKey: boolean) => void;
  onInsertSelected: () => void;
  onTakeOut: (id: string) => void;
  onUpdateItemConfig: (id: string, config: Record<string, unknown>) => void;
}) {
  const drag = useSlotDrag();
  const over = useDropOver(slotId);
  const dragging = Boolean(drag?.draggingId) && drag?.draggingId !== item?.id;
  const waiting = drag?.addTarget === slotId;

  if (!item) {
    const raised = canInsertSelected || dragging;
    return (
      <button
        type="button"
        {...dropAttrs(slotId)}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={() => (canInsertSelected ? onInsertSelected() : drag?.requestAdd(slotId))}
        className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-3 text-center text-xs hover:border-[var(--tool-primary)] ${
          fixedHeight ? "min-h-0" : "min-h-[120px]"
        }`}
        style={{
          // 위젯을 고르거나 끄는 동안에는 빈 칸이 자유 배치 위젯 위로 올라와서, 위젯에 가려져 있어도 누르거나 놓을 수 있다.
          ...(raised ? { position: "relative", zIndex: 9000 } : null),
          borderColor: over || waiting ? "var(--tool-primary)" : "rgba(94,106,210,0.45)",
          color: "rgba(94,106,210,0.9)",
          backgroundColor: over ? "rgba(94,106,210,0.22)" : waiting ? "rgba(94,106,210,0.14)" : "rgba(94,106,210,0.05)",
          boxShadow: over ? DROP_GLOW : undefined,
          fontFamily: "var(--font-ui)",
        }}
      >
        <span className="font-medium">{slotLabel}</span>
        <span>
          {dragging
            ? "여기에 놓기"
            : canInsertSelected
              ? "+ 선택한 위젯 넣기"
              : waiting
                ? "오른쪽 목록에서 위젯을 골라요"
                : "+ 위젯 추가"}
        </span>
        {!dragging && !canInsertSelected && !waiting && (
          <span className="text-[10px] opacity-70">또는 위젯을 끌어다 놓기</span>
        )}
      </button>
    );
  }
  return (
    <SlotItem
      item={item}
      widgetData={widgetData}
      sizing={fixedHeight ? "full" : "grow"}
      inert
      attrs={dropAttrs(slotId)}
      className="cursor-grab select-none"
      style={{
        outline: selected ? "2px solid var(--tool-primary)" : "1px dashed rgba(94,106,210,0.35)",
        boxShadow: over ? DROP_GLOW : undefined,
        opacity: drag?.draggingId === item.id ? 0.4 : undefined,
        ...(dragging ? { zIndex: 9000 } : null),
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect(item.id, e.shiftKey);
      }}
      onPointerDown={(e) => drag?.begin(e, item)}
      onConfigChange={
        item.kind === "widget" ? (patch) => onUpdateItemConfig(item.id, { ...item.config, ...patch }) : undefined
      }
    >
      <span
        className="pointer-events-none absolute top-1 left-1 rounded px-1.5 py-0.5 text-[10px]"
        style={{ backgroundColor: "rgba(94,106,210,0.85)", color: "#fff", fontFamily: "var(--font-ui)" }}
      >
        {slotLabel}
      </span>
      {over && (
        <span
          className="pointer-events-none absolute inset-0 flex items-center justify-center rounded text-xs font-medium"
          style={{ backgroundColor: "rgba(94,106,210,0.35)", color: "#fff", fontFamily: "var(--font-ui)" }}
        >
          놓으면 자리 바꾸기
        </span>
      )}
      {selected && !drag?.draggingId && (
        <div
          className="absolute -top-3 right-1 z-10 flex gap-1"
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <Button title="자유 배치로 꺼내기" onClick={() => onTakeOut(item.id)} size="xs" className="min-w-6 px-1 text-[11px]">
            꺼내기
          </Button>
        </div>
      )}
    </SlotItem>
  );
}
