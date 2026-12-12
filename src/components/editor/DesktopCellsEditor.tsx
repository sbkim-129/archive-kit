"use client";

import { useRef, useState } from "react";
import type { DesktopCellDef } from "@/lib/layout/types";
import { DESKTOP_CELL_MIN, DESKTOP_CELLS_MAX, DESKTOP_WIDTH } from "@/lib/layout/desktop";
import { Button, TextInput } from "@/components/tool";

const W = 480;
const K = W / DESKTOP_WIDTH;
type Drag = { id: string; mode: "move" | "resize"; px: number; py: number; base: DesktopCellDef };

/**
 * 바탕화면 칸 직접 그리기(docs/features/page-types.md). 판을 작게 줄인 그림 위에서 칸을 끌어 옮기고, 오른쪽 아래 모서리를 끌어
 * 크기를 바꾸고, "+ 칸 추가"로 늘린다. 칸을 눌러 이름을 붙이거나 지운다(지운 칸의 위젯은 자유 배치로 돌아간다).
 */
export function DesktopCellsEditor({
  cells,
  boardHeight,
  topInset,
  onChange,
}: {
  cells: DesktopCellDef[];
  boardHeight: number;
  /** 칸을 놓을 수 있는 맨 위(창 제목 줄 높이). */
  topInset: number;
  onChange: (cells: DesktopCellDef[]) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<DesktopCellDef[] | null>(null);
  const drag = useRef<Drag | null>(null);
  const view = draft ?? cells;
  const H = boardHeight * K;
  const sel = view.find((c) => c.id === selected) ?? null;

  function clamp(c: DesktopCellDef): DesktopCellDef {
    const width = Math.min(DESKTOP_WIDTH, Math.max(DESKTOP_CELL_MIN, Math.round(c.width)));
    const height = Math.min(boardHeight, Math.max(DESKTOP_CELL_MIN, Math.round(c.height)));
    return {
      ...c,
      width,
      height,
      left: Math.min(DESKTOP_WIDTH - width, Math.max(0, Math.round(c.left))),
      top: Math.min(boardHeight - height, Math.max(topInset, Math.round(c.top))),
    };
  }

  function start(e: React.PointerEvent, cell: DesktopCellDef, mode: Drag["mode"]) {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelected(cell.id);
    drag.current = { id: cell.id, mode, px: e.clientX, py: e.clientY, base: cell };
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    // 판 좌표로 바꾸고 8px 단위로 맞춘다.
    const dx = Math.round((e.clientX - d.px) / K / 8) * 8;
    const dy = Math.round((e.clientY - d.py) / K / 8) * 8;
    const next =
      d.mode === "move"
        ? { ...d.base, left: d.base.left + dx, top: d.base.top + dy }
        : { ...d.base, width: d.base.width + dx, height: d.base.height + dy };
    setDraft(cells.map((c) => (c.id === d.id ? clamp(next) : c)));
  }
  function end() {
    if (drag.current && draft) onChange(draft);
    drag.current = null;
    setDraft(null);
  }

  function add() {
    const n = Math.max(0, ...cells.map((c) => Number(c.id.replace(/^\D+/, "")) || 0)) + 1;
    const offset = (cells.length % 6) * 24;
    const cell = clamp({
      id: `D${n}`,
      left: 440 + offset,
      top: boardHeight / 2 - 60 + offset,
      width: 160,
      height: 120,
    });
    onChange([...cells, cell]);
    setSelected(cell.id);
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div
        className="relative overflow-hidden rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-canvas)]"
        style={{ width: W, height: H }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerDown={() => setSelected(null)}
      >
        {topInset > 0 && (
          <div
            className="absolute top-0 right-0 left-0 border-b border-[var(--tool-hairline)] bg-[var(--tool-surface-2)]"
            style={{ height: topInset * K }}
          />
        )}
        {view.map((c) => (
          <div
            key={c.id}
            title="끌어서 옮기기"
            className="absolute flex cursor-move touch-none flex-col items-center justify-center rounded-md border text-[11px] select-none"
            style={{
              left: c.left * K,
              top: c.top * K,
              width: c.width * K,
              height: c.height * K,
              borderColor: c.id === selected ? "var(--tool-primary)" : "rgba(94,106,210,0.45)",
              backgroundColor: c.id === selected ? "rgba(94,106,210,0.28)" : "rgba(94,106,210,0.1)",
              color: "var(--tool-ink)",
            }}
            onPointerDown={(e) => start(e, c, "move")}
          >
            <span className="truncate px-1 font-medium">{c.label || `칸 ${c.id.replace(/^\D+/, "")}`}</span>
            <span className="text-[10px] text-[var(--tool-ink-subtle)]">{c.id}</span>
            <span
              title="끌어서 크기 바꾸기"
              className="absolute right-0 bottom-0 h-3 w-3 cursor-nwse-resize rounded-tl-sm"
              style={{ backgroundColor: "var(--tool-primary)" }}
              onPointerDown={(e) => start(e, c, "resize")}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button disabled={cells.length >= DESKTOP_CELLS_MAX} onClick={add}>
          + 칸 추가
        </Button>
        {sel && (
          <>
            <TextInput
              size="sm"
              value={cells.find((c) => c.id === sel.id)?.label ?? ""}
              onChange={(e) =>
                onChange(cells.map((c) => (c.id === sel.id ? { ...c, label: e.target.value || undefined } : c)))
              }
              placeholder={`칸 ${sel.id.replace(/^\D+/, "")}`}
              maxLength={20}
              aria-label="칸 이름"
              className="w-32 text-xs"
            />
            <span className="font-mono text-[11px] text-[var(--tool-ink-subtle)]">
              {sel.width}×{sel.height}
            </span>
            <Button
              className="hover:!text-red-400"
              onClick={() => {
                onChange(cells.filter((c) => c.id !== sel.id));
                setSelected(null);
              }}
            >
              이 칸 지우기
            </Button>
          </>
        )}
        <span className="text-[11px] text-[var(--tool-ink-subtle)]">
          칸을 끌어 옮기고 오른쪽 아래 모서리로 크기를 바꿔요. 지운 칸의 위젯은 자유 배치로 돌아가요.
        </span>
      </div>
    </div>
  );
}
