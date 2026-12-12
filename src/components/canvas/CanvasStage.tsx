"use client";

import { useEffect, useRef, useState } from "react";
import Moveable from "react-moveable";
import type { LayoutDocument, StickerItem, ThemeOverrides } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { themeCssVars } from "@/lib/layout/theme-vars";
import { resolveStickerPosition, toBlockAnchor, toPageAnchor, computeMaxItemBottom, type BlockRect } from "@/lib/layout/sticker-position";
import { useBlockRects } from "./use-block-rects";
import { MobileGrid } from "./MobileGrid";
import { ItemVisual } from "./ItemVisual";
import { codeBaseSize } from "@/components/widgets/CodeWidget";
import { PageBackground } from "@/components/effects/PageBackground";
import { FREE_CANVAS_ATTR, useSlotDrag } from "@/components/editor/slot-drag";

const EMPTY_WIDGET_DATA: WidgetDataContext = { pairs: [], posts: [], admin: false };
/** 편집 중에만 보이는 정렬용 격자 간격(px). 저장되는 데이터에는 영향 없다. */
const GRID_SIZE = 20;

interface CanvasStageProps {
  doc: LayoutDocument;
  mergedTheme: ThemeOverrides;
  previewMode: "desktop" | "mobile";
  /** 모바일 미리보기에서 홈·페어는 그리드로, 글은 그대로 자유배치로 보여준다. */
  mobileMode?: "grid" | "freeform";
  maxWidth?: number;
  /** 넓은 판(별자리 캔버스)은 편집 화면보다 넓어도 줄이지 않고 옆으로 스크롤해서 편집한다. */
  minWidth?: number;
  selectedId: string | null;
  /** Shift+클릭으로 여러 개를 함께 선택했을 때, selectedId 말고 같이 강조 표시할 나머지 id들. */
  selectedIds?: string[];
  /** shiftKey가 true면 클릭한 항목을 선택 목록에 더하거나 뺀다(다중 선택). */
  onSelect: (id: string | null, shiftKey?: boolean) => void;
  onMoveEnd: (id: string, anchor: StickerItem["anchor"]) => void;
  /** 화살표 키로 선택된 항목(들)을 한 번에 옮길 때 쓴다 — 한 번의 되돌리기로 묶이도록 개별 onMoveEnd 대신 한 번만 부른다. */
  onMoveEndMany?: (updates: { id: string; anchor: StickerItem["anchor"] }[]) => void;
  onResizeEnd: (id: string, size: { w: number; h: number }, anchor: StickerItem["anchor"]) => void;
  onRotateEnd: (id: string, rotation: number) => void;
  onMeasure: (rects: BlockRect[], canvasWidth: number) => void;
  /** 위젯이 참고할 페어·글 데이터. */
  widgetData?: WidgetDataContext;
  /** 위젯 제목 같은 텍스트를 캔버스에서 더블클릭해 바로 고칠 수 있게 한다(있으면 인라인 편집이 켜진다). */
  onUpdateItemConfig?: (id: string, config: Record<string, unknown>) => void;
  /** 홈·페어는 콘텐츠 전부가 items로 들어가서 children이 필요 없다. */
  children?: React.ReactNode;
}

/** 편집기 미리보기: 콘텐츠는 children으로 받고, 스티커·위젯 배치·드래그·리사이즈·회전만 여기서 다룬다. */
export function CanvasStage({
  doc,
  mergedTheme,
  previewMode,
  mobileMode = "freeform",
  maxWidth = 720,
  minWidth,
  selectedId,
  selectedIds = [],
  onSelect,
  onMoveEnd,
  onMoveEndMany,
  onResizeEnd,
  onRotateEnd,
  onMeasure,
  widgetData = EMPTY_WIDGET_DATA,
  onUpdateItemConfig,
  children,
}: CanvasStageProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const stickerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragStartPos = useRef<{ left: number; top: number } | null>(null);
  const groupDragStart = useRef<Map<Element, { left: number; top: number }>>(new Map());
  const moveableRef = useRef<Moveable>(null);
  const [selectedNodes, setSelectedNodes] = useState<HTMLDivElement[]>([]);
  const { blockRects, canvasWidth } = useBlockRects(canvasRef, doc.items.length + previewMode.length);
  // 홈·페어 편집기에서 칸이 있으면: 고른 자유 배치 위젯 위에 "칸에 넣기" 손잡이를 띄우고, 판 위에 칸 위젯을 꺼내 놓을 수 있다.
  const slotDrag = useSlotDrag();

  const activeIds = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
  const activeKey = activeIds.join("|");
  const isGroup = activeIds.length > 1;

  useEffect(() => {
    onMeasure(blockRects, canvasWidth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blockRects, canvasWidth]);

  useEffect(() => {
    const ids = activeKey ? activeKey.split("|") : [];
    setSelectedNodes(ids.map((id) => stickerRefs.current.get(id)).filter((n): n is HTMLDivElement => Boolean(n)));
  }, [activeKey, doc.items.length]);

  // 화살표 키·되돌리기처럼 드래그 말고 다른 방법으로 위치가 바뀌면 Moveable은 모르니, 선택 박스를 다시 맞춘다.
  useEffect(() => {
    moveableRef.current?.updateRect();
  }, [doc.items, blockRects, canvasWidth, selectedNodes]);

  useEffect(() => {
    const ids = activeKey ? activeKey.split("|") : [];
    if (ids.length === 0) return;

    function isTypingTarget(el: Element | null) {
      if (!el) return false;
      return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable;
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      if (isTypingTarget(document.activeElement)) return;
      e.preventDefault();

      const step = e.shiftKey ? GRID_SIZE * 5 : GRID_SIZE;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;

      const updates = ids
        .map((id) => doc.items.find((it) => it.id === id))
        .filter((it): it is NonNullable<typeof it> => Boolean(it))
        .map((item) => {
          const pos = resolveStickerPosition(item.anchor, blockRects, canvasWidth);
          const left = pos.left + dx;
          const top = pos.top + dy;
          const anchor =
            item.anchor.mode === "block" ? toBlockAnchor(left, top, blockRects) : toPageAnchor(left, top, canvasWidth);
          return { id: item.id, anchor };
        });
      if (updates.length > 0) onMoveEndMany?.(updates);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeKey, doc.items, blockRects, canvasWidth, onMoveEndMany]);

  const selectedItem = doc.items.find((it) => it.id === selectedId) ?? null;
  const showGrid = previewMode === "mobile" && mobileMode === "grid";
  const extraBottom = showGrid ? 0 : computeMaxItemBottom(doc.items, blockRects, canvasWidth);

  function anchorFor(item: { anchor: StickerItem["anchor"] }, left: number, top: number) {
    return item.anchor.mode === "block" ? toBlockAnchor(left, top, blockRects) : toPageAnchor(left, top, canvasWidth);
  }

  return (
    // relative: Moveable 선택 박스(position:absolute)가 이 div를 기준으로 자리를 잡게 해서,
    // 편집 화면의 스크롤 영역이 움직여도 위젯과 함께 스크롤되게 한다. 없으면 <body> 기준이 돼서 어긋난다.
    <div className="relative p-6">
      {/* 캔버스 폭(canvasWidth)을 위젯이 실제로 채우는 폭(예: 1040px)과 똑같이 맞춰야 한다.
          예전엔 이 안쪽 padding이 폭을 깎아먹어서, "꽉 채우기" 위젯이 프레임 오른쪽 밖으로
          삐져나와 보이는 버그가 있었다 — 여백은 이 바깥 div에서만 준다. */}
      <div
        ref={canvasRef}
        {...{ [FREE_CANVAS_ATTR]: "" }}
        className="content-surface relative mx-auto rounded-xl transition-[max-width]"
        style={{
          maxWidth: previewMode === "mobile" ? 390 : maxWidth,
          ...(minWidth && previewMode !== "mobile" ? { minWidth } : null),
          backgroundColor: "var(--pa-bg)",
          color: "var(--pa-ink)",
          ...themeCssVars(mergedTheme),
          ...(extraBottom > 0 ? { minHeight: extraBottom + 40 } : undefined),
        }}
      >
        <PageBackground setting={mergedTheme.background} fixed={false} />
        {!showGrid && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(rgba(94,106,210,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(94,106,210,0.16) 1px, transparent 1px)",
              backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
            }}
          />
        )}
        {children}

        {showGrid ? (
          <MobileGrid items={doc.items} widgetData={widgetData} />
        ) : (
          doc.items.map((item) => {
            if (previewMode === "mobile" && item.mobile?.hide) return null;
            const pos = resolveStickerPosition(item.anchor, blockRects, canvasWidth);
            const isSelected = activeIds.includes(item.id);
            return (
              <div
                key={item.id}
                data-item-id={item.id}
                ref={(node) => {
                  if (node) stickerRefs.current.set(item.id, node);
                  else stickerRefs.current.delete(item.id);
                }}
                onMouseDown={(e) => {
                  // 여러 개가 선택된 상태에서 그중 하나를 누르면 선택을 풀지 않고 그대로 같이 끌 수 있게 둔다.
                  if (!e.shiftKey && isGroup && isSelected) return;
                  onSelect(item.id, e.shiftKey);
                }}
                className="absolute cursor-move select-none"
                style={{
                  left: pos.left,
                  top: pos.top,
                  width: item.size.w,
                  height: item.size.h,
                  transform: `rotate(${item.rotation}deg)`,
                  zIndex: item.z,
                  outline: isSelected ? "2px solid var(--tool-primary)" : "none",
                  opacity: slotDrag?.draggingId === item.id ? 0.4 : undefined,
                }}
              >
                <div className="pointer-events-none h-full w-full">
                  <ItemVisual
                    item={item}
                    widgetData={widgetData}
                    onConfigChange={
                      item.kind === "widget" && onUpdateItemConfig
                        ? (patch) => onUpdateItemConfig(item.id, { ...item.config, ...patch })
                        : undefined
                    }
                  />
                </div>
              </div>
            );
          })
        )}

        {!showGrid && !isGroup && selectedItem && slotDrag?.hasSlots && !slotDrag.draggingId && (
          // 자유 배치 위젯을 칸으로 끌어 넣는 손잡이. 위젯 자체를 끌면 지금처럼 자유롭게 옮겨지고(칸 위에 겹쳐 둘 수도 있다),
          // 이 손잡이를 끌어야 칸에 들어간다.
          <button
            type="button"
            title="끌어서 칸에 넣기"
            className="absolute flex h-6 cursor-grab items-center gap-1 rounded-full px-2.5 text-[11px] font-medium whitespace-nowrap shadow-md active:cursor-grabbing"
            style={{
              ...(() => {
                const pos = resolveStickerPosition(selectedItem.anchor, blockRects, canvasWidth);
                // 위쪽에 자리가 없으면 위젯 아래에 띄운다(위젯 글자를 가리지 않게).
                const top = pos.top >= 34 ? pos.top - 32 : pos.top + selectedItem.size.h + 8;
                return { left: pos.left + 16, top };
              })(),
              zIndex: 9500,
              backgroundColor: "var(--tool-primary)",
              color: "#fff",
              fontFamily: "var(--font-ui)",
              touchAction: "none",
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => {
              e.stopPropagation();
              slotDrag.begin(e, selectedItem);
            }}
          >
            ⠿ 끌어서 칸에 넣기
          </button>
        )}
      </div>

      {!showGrid && isGroup && selectedNodes.length > 1 && (
        // 여러 개 선택: 함께 옮기기만 한다(크기·회전은 하나씩 고친다).
        <Moveable
          ref={moveableRef}
          target={selectedNodes}
          draggable
          throttleDrag={0}
          origin={false}
          snappable
          snapGridWidth={GRID_SIZE}
          snapGridHeight={GRID_SIZE}
          onDragGroupStart={({ events }) => {
            groupDragStart.current = new Map(
              events.map((ev) => [
                ev.target,
                {
                  left: parseFloat((ev.target as HTMLElement).style.left) || 0,
                  top: parseFloat((ev.target as HTMLElement).style.top) || 0,
                },
              ]),
            );
          }}
          onDragGroup={({ events, inputEvent }) => {
            // Shift를 누른 채 끌면 묶음 전체가 처음 움직인 방향(가로/세로)으로만 직선 이동한다.
            let lockAxis: "x" | "y" | null = null;
            const first = events[0];
            const firstStart = first ? groupDragStart.current.get(first.target) : undefined;
            if ((inputEvent as MouseEvent | undefined)?.shiftKey && first && firstStart) {
              lockAxis = Math.abs(first.left - firstStart.left) > Math.abs(first.top - firstStart.top) ? "x" : "y";
            }
            for (const ev of events) {
              const start = groupDragStart.current.get(ev.target);
              const l = lockAxis === "y" && start ? start.left : ev.left;
              const t = lockAxis === "x" && start ? start.top : ev.top;
              (ev.target as HTMLElement).style.left = `${l}px`;
              (ev.target as HTMLElement).style.top = `${t}px`;
            }
          }}
          onClickGroup={({ inputEvent }) => {
            // 묶음 위에는 Moveable의 투명한 끌기 영역이 덮여 있어서 항목의 onMouseDown이 안 불린다.
            // 끌지 않고 누르기만 했으면 그 자리의 항목을 찾아 Shift+클릭(빼기) 또는 그것만 선택으로 처리한다.
            const e = inputEvent as MouseEvent;
            const hit = document
              .elementsFromPoint(e.clientX, e.clientY)
              .find((el): el is HTMLElement => el instanceof HTMLElement && Boolean(el.dataset.itemId));
            if (hit?.dataset.itemId) onSelect(hit.dataset.itemId, e.shiftKey);
          }}
          onDragGroupEnd={({ targets, isDrag }) => {
            if (!isDrag) return;
            const updates = targets.flatMap((target) => {
              const el = target as HTMLElement;
              const item = doc.items.find((it) => it.id === el.dataset.itemId);
              if (!item) return [];
              const left = parseFloat(el.style.left) || 0;
              const top = parseFloat(el.style.top) || 0;
              return [{ id: item.id, anchor: anchorFor(item, left, top) }];
            });
            if (updates.length > 0) onMoveEndMany?.(updates);
          }}
        />
      )}

      {!showGrid && !isGroup && selectedItem && selectedNodes[0] && (
        <Moveable
          ref={moveableRef}
          target={selectedNodes[0]}
          draggable
          resizable
          rotatable
          throttleDrag={0}
          // 비율 맞춤을 켠 HTML 위젯은 그림처럼 가로세로 비율을 지킨 채 크기를 바꾼다.
          keepRatio={selectedItem.kind === "widget" && codeBaseSize(selectedItem.config) !== null}
          origin={false}
          snappable
          snapGridWidth={GRID_SIZE}
          snapGridHeight={GRID_SIZE}
          isDisplaySnapDigit
          onDragStart={({ target }) => {
            dragStartPos.current = {
              left: parseFloat((target as HTMLElement).style.left) || 0,
              top: parseFloat((target as HTMLElement).style.top) || 0,
            };
          }}
          onDrag={({ target, left, top, inputEvent }) => {
            // Shift를 누른 채 드래그하면 처음 움직인 방향(가로/세로)으로만 직선 이동한다.
            let l = left;
            let t = top;
            if ((inputEvent as MouseEvent | undefined)?.shiftKey && dragStartPos.current) {
              const dx = left - dragStartPos.current.left;
              const dy = top - dragStartPos.current.top;
              if (Math.abs(dx) > Math.abs(dy)) t = dragStartPos.current.top;
              else l = dragStartPos.current.left;
            }
            (target as HTMLElement).style.left = `${l}px`;
            (target as HTMLElement).style.top = `${t}px`;
          }}
          onDragEnd={({ target }) => {
            const left = parseFloat((target as HTMLElement).style.left) || 0;
            const top = parseFloat((target as HTMLElement).style.top) || 0;
            onMoveEnd(selectedItem.id, anchorFor(selectedItem, left, top));
          }}
          onResize={({ target, width, height, drag }) => {
            (target as HTMLElement).style.width = `${width}px`;
            (target as HTMLElement).style.height = `${height}px`;
            (target as HTMLElement).style.left = `${drag.left}px`;
            (target as HTMLElement).style.top = `${drag.top}px`;
          }}
          onResizeEnd={({ target }) => {
            const el = target as HTMLElement;
            const left = parseFloat(el.style.left) || 0;
            const top = parseFloat(el.style.top) || 0;
            const w = parseFloat(el.style.width) || selectedItem.size.w;
            const h = parseFloat(el.style.height) || selectedItem.size.h;
            onResizeEnd(selectedItem.id, { w, h }, anchorFor(selectedItem, left, top));
          }}
          onRotate={({ target, rotate }) => {
            (target as HTMLElement).style.transform = `rotate(${rotate}deg)`;
          }}
          onRotateEnd={({ target }) => {
            const match = /rotate\(([-\d.]+)deg\)/.exec((target as HTMLElement).style.transform);
            onRotateEnd(selectedItem.id, match ? parseFloat(match[1]) : 0);
          }}
        />
      )}
    </div>
  );
}
