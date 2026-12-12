"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { LayoutItem, StickerAnchor } from "@/lib/layout/types";
import { WIDGET_CATALOG } from "@/lib/widgets/catalog";
import { toPageAnchor } from "@/lib/layout/sticker-position";
import type { PlaceTarget } from "@/lib/layout/slot-place";

/** 끌기로 판단하는 최소 이동(px). 이보다 짧으면 누르기(선택)로 둔다. */
const DRAG_THRESHOLD = 6;

/** 놓을 수 있는 칸 표시. 칸 요소에 붙인다: data-drop-slot(칸 이름), data-drop-before(줄 칸에서 이 위젯 앞에). */
export function dropAttrs(slot: string, beforeId?: string): Record<string, string> {
  return beforeId ? { "data-drop-slot": slot, "data-drop-before": beforeId } : { "data-drop-slot": slot };
}
/** 자유 배치 판에 붙인다 — 칸 밖 판 위에 놓으면 그 자리로 꺼낸다. */
export const FREE_CANVAS_ATTR = "data-free-canvas";

/** 끌 때 손끝에 따라오는 이름. */
export function itemLabel(item: LayoutItem): string {
  return item.kind === "widget" ? (WIDGET_CATALOG[item.widgetType]?.label ?? "위젯") : "스티커";
}

interface DropOver {
  slot: string;
  beforeId?: string;
}

interface SlotDragApi {
  /** 끄는 중인 위젯 id. */
  draggingId: string | null;
  over: DropOver | null;
  /** 위젯을 누르면 부른다. 조금 움직이면 끌기가 시작되고, 안 움직이고 떼면 아무 일도 없다(선택은 원래 onMouseDown이 한다). */
  begin: (e: React.PointerEvent, item: LayoutItem) => void;
  /** 빈 칸의 "+ 위젯 추가": 오른쪽 위젯 목록에서 고르면 이 칸에 바로 들어간다. */
  requestAdd: (slot: string) => void;
  /** 지금 새 위젯을 기다리는 칸. */
  addTarget: string | null;
  /** 지금 화면에 칸이 있는지(없으면 자유 배치 위젯에 "칸에 넣기" 손잡이를 안 보여준다). */
  hasSlots: boolean;
}

const SlotDragContext = createContext<SlotDragApi | null>(null);

export function useSlotDrag(): SlotDragApi | null {
  return useContext(SlotDragContext);
}

/** 이 칸(또는 줄 칸의 이 위젯 앞)에 지금 놓으려는 중인지. */
export function useDropOver(slot: string, beforeId?: string): boolean {
  const api = useSlotDrag();
  return Boolean(api?.draggingId && api.over?.slot === slot && (api.over.beforeId ?? null) === (beforeId ?? null));
}

/** 손가락·마우스 아래에서 놓을 곳을 찾는다. 칸이 먼저, 그다음 자유 배치 판. */
function findDrop(x: number, y: number): { over: DropOver } | { free: StickerAnchor } | null {
  const stack = document.elementsFromPoint(x, y);
  for (const el of stack) {
    const slotEl = el.closest<HTMLElement>("[data-drop-slot]");
    if (slotEl?.dataset.dropSlot) {
      return { over: { slot: slotEl.dataset.dropSlot, beforeId: slotEl.dataset.dropBefore || undefined } };
    }
  }
  for (const el of stack) {
    const canvas = el.closest<HTMLElement>(`[${FREE_CANVAS_ATTR}]`);
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      // 판이 확대·축소돼 있어도 배치 좌표(offsetWidth 기준)로 바꾼다.
      const scale = canvas.offsetWidth > 0 ? rect.width / canvas.offsetWidth : 1;
      const left = Math.max(0, (x - rect.left) / scale - 16);
      const top = Math.max(0, (y - rect.top) / scale - 16);
      return { free: toPageAnchor(left, top, canvas.offsetWidth) };
    }
  }
  return null;
}

/**
 * 편집 화면의 위젯 끌어다 놓기(칸 ↔ 칸, 자유 배치 → 칸, 칸 → 자유 배치). 끄는 동안 손끝에 이름표가 따라오고, 놓을 칸이 빛난다.
 * onDrop이 실제로 옮긴다(slot-place.ts의 placeItem).
 */
export function SlotDragProvider({
  onDrop,
  onRequestAdd,
  addTarget,
  hasSlots,
  children,
}: {
  onDrop: (id: string, target: PlaceTarget) => void;
  onRequestAdd: (slot: string) => void;
  addTarget: string | null;
  hasSlots: boolean;
  children: ReactNode;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [over, setOver] = useState<DropOver | null>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ id: string; label: string; x: number; y: number; pointerId: number } | null>(null);
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  }, [onDrop]);

  useEffect(() => {
    function moveGhost(x: number, y: number) {
      if (ghostRef.current) ghostRef.current.style.transform = `translate(${x + 14}px, ${y + 14}px)`;
    }
    function onMove(e: PointerEvent) {
      const p = pending.current;
      if (!p || p.pointerId !== e.pointerId) return;
      if (!draggingId) {
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_THRESHOLD) return;
        setDraggingId(p.id);
        setLabel(p.label);
        document.body.style.cursor = "grabbing";
        document.body.style.userSelect = "none";
      }
      e.preventDefault();
      moveGhost(e.clientX, e.clientY);
      const found = findDrop(e.clientX, e.clientY);
      const next = found && "over" in found ? found.over : null;
      setOver((prev) => (prev?.slot === next?.slot && prev?.beforeId === next?.beforeId ? prev : next));
    }
    function onUp(e: PointerEvent) {
      const p = pending.current;
      if (!p || p.pointerId !== e.pointerId) return;
      pending.current = null;
      if (draggingId) {
        const found = findDrop(e.clientX, e.clientY);
        if (found) onDropRef.current(p.id, "over" in found ? found.over : { free: found.free });
      }
      setDraggingId(null);
      setOver(null);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || !pending.current) return;
      pending.current = null;
      setDraggingId(null);
      setOver(null);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [draggingId]);

  const api: SlotDragApi = {
    draggingId,
    over,
    begin(e, item) {
      if (e.button !== 0) return;
      // 위젯 안에서 글자를 고치거나(인라인 편집) 버튼·입력칸을 누를 때는 끌기를 시작하지 않는다.
      if ((e.target as Element).closest("input, textarea, select, [contenteditable=true]")) return;
      pending.current = { id: item.id, label: itemLabel(item), x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    },
    requestAdd: onRequestAdd,
    addTarget,
    hasSlots,
  };

  return (
    <SlotDragContext.Provider value={api}>
      {children}
      {draggingId &&
        createPortal(
          <div
            ref={ghostRef}
            className="pointer-events-none fixed top-0 left-0 z-[10000] rounded-full px-3 py-1.5 text-xs font-medium shadow-lg"
            style={{
              backgroundColor: "var(--tool-primary)",
              color: "#fff",
              fontFamily: "var(--font-ui)",
              transform: "translate(-9999px, -9999px)",
            }}
          >
            {label}
            <span className="ml-1.5 opacity-80">{over ? "· 놓으면 이 칸에" : "· 칸이나 빈 곳에 놓기"}</span>
          </div>,
          document.body,
        )}
    </SlotDragContext.Provider>
  );
}
