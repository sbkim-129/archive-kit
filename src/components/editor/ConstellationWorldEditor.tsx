"use client";

import { useRef, useState } from "react";
import type { ConstellationGroup, ConstellationSetting, LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { ConstellationWorld, GroupGrid } from "@/components/canvas/ConstellationWorld";
import { SlotItem } from "@/components/canvas/SidebarColumn";
import { groupItemSize, groupSlot } from "@/lib/layout/constellation";
import { DROP_GLOW } from "./SlotCellEditor";
import { dropAttrs, useSlotDrag } from "./slot-drag";
import { Button } from "@/components/tool";
/**
 * 편집 화면의 별자리 캔버스 판. 그룹 이름표 옆 손잡이(✥)를 끌어 그룹을 옮기고, 그룹 안 위젯은 눌러서 선택·순서 바꾸기·꺼내기,
 * 끌어서 다른 위젯 앞·다른 그룹·빈 곳으로 옮긴다. 맨 끝 칸에 놓거나 "+ 선택한 위젯 넣기"·"+ 위젯 추가"를 하면 그 그룹 맨 끝에 들어간다
 * (정해진 간격으로 자동 정렬).
 */
export function ConstellationWorldEditor({
  setting,
  groups,
  itemsByGroup,
  widgetData,
  selectedIds,
  canInsertSelected,
  onSelect,
  onInsertSelected,
  onTakeOut,
  onMove,
  onMoveGroup,
  onUpdateItemConfig,
}: {
  setting: ConstellationSetting;
  groups: ConstellationGroup[];
  itemsByGroup: Map<string, LayoutItem[]>;
  widgetData: WidgetDataContext;
  selectedIds: string[];
  canInsertSelected: boolean;
  onSelect: (id: string, shiftKey: boolean) => void;
  onInsertSelected: (groupId: string) => void;
  onTakeOut: (id: string) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onMoveGroup: (groupId: string, x: number, y: number) => void;
  onUpdateItemConfig: (id: string, config: Record<string, unknown>) => void;
}) {
  // 끄는 중인 그룹의 임시 자리(놓을 때 저장).
  const [dragging, setDragging] = useState<{ id: string; x: number; y: number } | null>(null);
  const start = useRef<{ px: number; py: number; gx: number; gy: number } | null>(null);

  const shown = groups.map((g) => (dragging?.id === g.id ? { ...g, x: dragging.x, y: dragging.y } : g));
  const drag = useSlotDrag();
  const itemDragging = Boolean(drag?.draggingId);

  return (
    <ConstellationWorld
      setting={setting}
      groups={shown}
      renderLabelExtra={(group) => (
        <span
          title="끌어서 그룹 옮기기"
          className="flex h-6 w-6 cursor-grab touch-none items-center justify-center rounded-full text-xs active:cursor-grabbing"
          style={{ backgroundColor: "rgba(94,106,210,0.85)", color: "#fff", fontFamily: "var(--font-ui)" }}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            start.current = { px: e.clientX, py: e.clientY, gx: group.x, gy: group.y };
            setDragging({ id: group.id, x: group.x, y: group.y });
          }}
          onPointerMove={(e) => {
            const s = start.current;
            if (!s || dragging?.id !== group.id) return;
            setDragging({
              id: group.id,
              x: Math.round(s.gx + e.clientX - s.px),
              y: Math.round(s.gy + e.clientY - s.py),
            });
          }}
          onPointerUp={() => {
            if (dragging?.id === group.id) onMoveGroup(group.id, Math.max(0, dragging.x), Math.max(40, dragging.y));
            start.current = null;
            setDragging(null);
          }}
        >
          ✥
        </span>
      )}
      renderGroup={(group) => {
        const items = itemsByGroup.get(group.id) ?? [];
        const slot = groupSlot(group.id);
        const over = itemDragging && drag?.over?.slot === slot ? drag.over : null;
        const waiting = drag?.addTarget === slot;
        return (
          <div {...dropAttrs(slot)} className="rounded-lg p-1" style={{ outline: "1px dashed rgba(140,155,255,0.6)" }}>
            <GroupGrid group={group}>
              {items.map((item, i) => {
                const selected = selectedIds.includes(item.id);
                return (
                  <SlotItem
                    key={item.id}
                    item={item}
                    widgetData={widgetData}
                    inert
                    attrs={dropAttrs(slot, item.id)}
                    className="cursor-grab select-none"
                    sizing="fixed"
                    style={{
                      ...groupItemSize(group, item),
                      outline: selected ? "2px solid var(--tool-primary)" : undefined,
                      opacity: drag?.draggingId === item.id ? 0.4 : undefined,
                      // 놓으면 이 위젯 앞에 끼워진다 — 왼쪽에 굵은 선.
                      boxShadow: over?.beforeId === item.id ? "-6px 0 0 -2px var(--tool-primary)" : undefined,
                    }}
                    onPointerDown={(e) => drag?.begin(e, item)}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onSelect(item.id, e.shiftKey);
                    }}
                    onConfigChange={
                      item.kind === "widget"
                        ? (patch) => onUpdateItemConfig(item.id, { ...item.config, ...patch })
                        : undefined
                    }
                  >
                    {selected && !itemDragging && (
                      <div
                        className="absolute -top-3 right-1 z-10 flex gap-1"
                        onMouseDown={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                      >
                        <Button
                          title="앞으로"
                          disabled={i === 0}
                          onClick={() => onMove(item.id, "up")}
                          size="xs"
                          className="min-w-6 px-1 text-[11px]"
                        >
                          ◀
                        </Button>
                        <Button
                          title="뒤로"
                          disabled={i === items.length - 1}
                          onClick={() => onMove(item.id, "down")}
                          size="xs"
                          className="min-w-6 px-1 text-[11px]"
                        >
                          ▶
                        </Button>
                        <Button
                          title="자유 배치로 꺼내기"
                          onClick={() => onTakeOut(item.id)}
                          size="xs"
                          className="min-w-6 px-1 text-[11px]"
                        >
                          꺼내기
                        </Button>
                      </div>
                    )}
                  </SlotItem>
                );
              })}
              <button
                type="button"
                {...dropAttrs(slot)}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => (canInsertSelected ? onInsertSelected(group.id) : drag?.requestAdd(slot))}
                className="flex h-20 w-32 items-center justify-center rounded-lg border border-dashed px-2 text-center text-[11px]"
                style={{
                  ...(canInsertSelected || itemDragging ? { position: "relative", zIndex: 9000 } : null),
                  borderColor: waiting ? "var(--tool-primary)" : "rgba(140,155,255,0.7)",
                  color: "rgba(170,180,255,0.95)",
                  backgroundColor: over && !over.beforeId ? "rgba(94,106,210,0.35)" : "rgba(94,106,210,0.12)",
                  boxShadow: over && !over.beforeId ? DROP_GLOW : undefined,
                  fontFamily: "var(--font-ui)",
                }}
              >
                {itemDragging
                  ? "맨 끝에 놓기"
                  : canInsertSelected
                    ? "+ 선택한 위젯 넣기"
                    : waiting
                      ? "오른쪽 목록에서 위젯을 골라요"
                      : "+ 위젯 추가 · 또는 끌어다 놓기"}
              </button>
            </GroupGrid>
          </div>
        );
      }}
    />
  );
}
