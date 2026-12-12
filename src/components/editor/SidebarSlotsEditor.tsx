"use client";

import type { LayoutItem, SidebarSetting, ThemeOverrides } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { themeCssVars } from "@/lib/layout/theme-vars";
import { SlotItem } from "@/components/canvas/SidebarColumn";
import { SIDEBAR_SLOT } from "@/lib/layout/page-layout";
import { DROP_GLOW } from "./SlotCellEditor";
import { dropAttrs, useSlotDrag } from "./slot-drag";
import { Button } from "@/components/tool";
/**
 * 편집 화면의 2단 고정 영역 칸 줄. 누르면 선택(오른쪽 패널에서 설정), 칸마다 위/아래 순서·꺼내기 버튼.
 * 위젯을 끌어서 줄 사이(놓은 위젯 앞)에 끼우거나 밖으로 꺼내고, 맨 아래 칸으로 "선택한 위젯 넣기"·"+ 위젯 추가"를 한다.
 * 끌어다 놓기·넣기는 어느 탭에서나 되고, 위젯 설정(선택)은 첫 탭에서 한다(고정 영역 위젯은 첫 탭에 들어 있다).
 */
export function SidebarSlotsEditor({
  sidebar,
  items,
  mergedTheme,
  widgetData,
  selectedIds,
  editable,
  canInsertSelected,
  onSelect,
  onMove,
  onTakeOut,
  onInsertSelected,
  onUpdateItemConfig,
}: {
  sidebar: SidebarSetting;
  items: LayoutItem[];
  mergedTheme: ThemeOverrides;
  widgetData: WidgetDataContext;
  selectedIds: string[];
  /** 첫 탭에서만 눌러서 선택·설정할 수 있다(고정 영역 위젯은 첫 탭에 들어 있다). 끌기·넣기는 어느 탭에서나. */
  editable: boolean;
  canInsertSelected: boolean;
  onSelect: (id: string, shiftKey: boolean) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onTakeOut: (id: string) => void;
  onInsertSelected: () => void;
  onUpdateItemConfig: (id: string, config: Record<string, unknown>) => void;
}) {
  const drag = useSlotDrag();
  const dragging = Boolean(drag?.draggingId);
  const over = dragging && drag?.over?.slot === SIDEBAR_SLOT ? drag.over : null;
  const waiting = drag?.addTarget === SIDEBAR_SLOT;
  return (
    <div className="shrink-0 pt-6" style={{ width: sidebar.width }}>
      <div
        {...dropAttrs(SIDEBAR_SLOT)}
        className="content-surface flex flex-col gap-4 rounded-xl p-0"
        style={{ backgroundColor: "transparent", ...themeCssVars(mergedTheme) }}
      >
        <div className="flex items-center justify-between font-[var(--font-ui)] text-[11px] text-[var(--tool-ink-subtle)]">
          <span>고정 영역</span>
          {!editable && <span>위젯 설정은 첫 탭에서 고쳐요</span>}
        </div>
        {items.map((item, i) => {
          const selected = selectedIds.includes(item.id);
          return (
            <SlotItem
              key={item.id}
              item={item}
              widgetData={widgetData}
              attrs={dropAttrs(SIDEBAR_SLOT, item.id)}
              className="cursor-grab select-none"
              style={{
                outline: selected ? "2px solid var(--tool-primary)" : "1px dashed rgba(94,106,210,0.35)",
                opacity: drag?.draggingId === item.id ? 0.4 : undefined,
                // 놓으면 이 위젯 앞에 끼워진다 — 위쪽에 굵은 선.
                boxShadow: over?.beforeId === item.id ? "0 -6px 0 -2px var(--tool-primary)" : undefined,
              }}
              onPointerDown={(e) => drag?.begin(e, item)}
              inert
              onMouseDown={
                editable
                  ? (e) => {
                      e.stopPropagation();
                      onSelect(item.id, e.shiftKey);
                    }
                  : undefined
              }
              onConfigChange={
                editable && item.kind === "widget"
                  ? (patch) => onUpdateItemConfig(item.id, { ...item.config, ...patch })
                  : undefined
              }
            >
              {editable && (
                <>
                  {selected && !dragging && (
                    <div
                      className="absolute -top-3 right-1 z-10 flex gap-1"
                      onMouseDown={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <Button
                        title="위로"
                        disabled={i === 0}
                        onClick={() => onMove(item.id, "up")}
                        size="xs"
                        className="min-w-6 px-1 text-[11px]"
                      >
                        ▲
                      </Button>
                      <Button
                        title="아래로"
                        disabled={i === items.length - 1}
                        onClick={() => onMove(item.id, "down")}
                        size="xs"
                        className="min-w-6 px-1 text-[11px]"
                      >
                        ▼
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
                </>
              )}
            </SlotItem>
          );
        })}
        <button
          type="button"
          {...dropAttrs(SIDEBAR_SLOT)}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => (canInsertSelected ? onInsertSelected() : drag?.requestAdd(SIDEBAR_SLOT))}
          className="flex min-h-[72px] items-center justify-center rounded-lg border border-dashed border-[var(--tool-hairline)] px-3 text-center text-xs text-[var(--tool-ink-subtle)] hover:border-[var(--tool-primary)] hover:text-[var(--tool-ink)]"
          style={{
            fontFamily: "var(--font-ui)",
            ...(over && !over.beforeId ? { boxShadow: DROP_GLOW, color: "var(--tool-ink)" } : null),
            ...(waiting ? { borderColor: "var(--tool-primary)", color: "var(--tool-ink)" } : null),
          }}
        >
          {dragging
            ? "맨 아래에 놓기"
            : canInsertSelected
              ? "+ 선택한 위젯을 여기에 넣기"
              : waiting
                ? "오른쪽 목록에서 위젯을 골라요"
                : "+ 위젯 추가 · 또는 위젯을 끌어다 놓기"}
        </button>
      </div>
    </div>
  );
}
