"use client";

import { useRef, useState } from "react";
import type { GridShape } from "@/lib/layout/types";
import {
  GRID_MAX_COLS,
  GRID_MAX_ROWS,
  addColumn,
  addRow,
  downNeighbor,
  gridCells,
  mergeCells,
  moveBoundary,
  removeColumn,
  removeRow,
  rightNeighbor,
  splitCell,
} from "@/lib/layout/grid-shape";
import { Button, Range, TextInput } from "@/components/tool";

const W = 480;
/** 비율 줄(다이어리 면)일 때 그림 높이. */
const FR_HEIGHT = 260;
/** 최소 높이(px) 줄을 그림에서 보일 높이. */
function pxRowHeight(h: number): number {
  return h > 0 ? Math.min(140, Math.max(48, h / 3)) : 56;
}

/**
 * 칸 모양 직접 짜기(docs/features/page-types.md). 작은 그림에서 열(·비율 줄) 경계선을 끌어 너비를 바꾸고, 칸을 눌러 골라
 * 이름 붙이기·오른쪽/아래와 합치기·나누기, 열·줄을 끝에 더하거나 뺀다. 바꾸는 즉시 아래 미리보기에 반영된다.
 * rowMode px: 줄 크기가 최소 높이(에디토리얼), fr: 비율(다이어리 면).
 */
export function GridShapeEditor({
  shape,
  onChange,
  rowMode,
  prefix,
  title,
}: {
  shape: GridShape;
  onChange: (shape: GridShape) => void;
  rowMode: "px" | "fr";
  /** 새 칸 이름 앞부분(ed·L·R). */
  prefix: string;
  title?: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  // 경계선을 끄는 동안은 그림만 바꾸고, 놓을 때 한 번 저장한다(되돌리기 한 번에 묶이게).
  const [draft, setDraft] = useState<GridShape | null>(null);
  const drag = useRef<{ kind: "col" | "row"; index: number; start: number; base: GridShape } | null>(null);
  const view = draft ?? shape;
  const cells = gridCells(view);
  const sel = cells.find((c) => c.id === selected) ?? null;

  const colTotal = view.cols.reduce((a, b) => a + b, 0);
  const colX = view.cols.reduce<number[]>((acc, c) => [...acc, acc[acc.length - 1] + (c / colTotal) * W], [0]);
  const rowHeights =
    rowMode === "fr"
      ? view.rows.map((r) => (r / view.rows.reduce((a, b) => a + b, 0)) * FR_HEIGHT)
      : view.rows.map(pxRowHeight);
  const rowY = rowHeights.reduce<number[]>((acc, h) => [...acc, acc[acc.length - 1] + h], [0]);
  const H = rowY[rowY.length - 1];

  function startDrag(e: React.PointerEvent, kind: "col" | "row", index: number) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { kind, index, start: kind === "col" ? e.clientX : e.clientY, base: shape };
  }
  function moveDrag(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const delta = (d.kind === "col" ? e.clientX : e.clientY) - d.start;
    if (d.kind === "col") {
      const total = d.base.cols.reduce((a, b) => a + b, 0);
      setDraft({ ...d.base, cols: moveBoundary(d.base.cols, d.index, (delta / W) * total) });
    } else {
      const total = d.base.rows.reduce((a, b) => a + b, 0);
      setDraft({ ...d.base, rows: moveBoundary(d.base.rows, d.index, (delta / FR_HEIGHT) * total) });
    }
  }
  function endDrag() {
    if (drag.current && draft) onChange(draft);
    drag.current = null;
    setDraft(null);
  }

  const right = sel ? rightNeighbor(view, sel.id) : null;
  const down = sel ? downNeighbor(view, sel.id) : null;
  const merged = sel ? sel.r1 > sel.r0 || sel.c1 > sel.c0 : false;

  return (
    <div className="flex flex-col gap-2.5">
      {title && <span className="text-xs text-[var(--tool-ink-muted)]">{title}</span>}
      <div
        className="relative rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-canvas)]"
        style={{ width: W, height: H }}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {cells.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelected(c.id === selected ? null : c.id)}
            className="absolute flex flex-col items-center justify-center rounded-md border text-[11px]"
            style={{
              left: colX[c.c0] + 3,
              top: rowY[c.r0] + 3,
              width: colX[c.c1 + 1] - colX[c.c0] - 6,
              height: rowY[c.r1 + 1] - rowY[c.r0] - 6,
              borderColor: c.id === selected ? "var(--tool-primary)" : "rgba(94,106,210,0.45)",
              backgroundColor: c.id === selected ? "rgba(94,106,210,0.25)" : "rgba(94,106,210,0.08)",
              color: "var(--tool-ink)",
            }}
          >
            <span className="font-medium">{c.label}</span>
            <span className="text-[10px] text-[var(--tool-ink-subtle)]">{c.id}</span>
          </button>
        ))}
        {/* 열 경계선 */}
        {colX.slice(1, -1).map((x, i) => (
          <div
            key={`c${i}`}
            title="끌어서 열 너비 바꾸기"
            className="absolute top-0 z-10 cursor-col-resize touch-none"
            style={{ left: x - 5, width: 10, height: H }}
            onPointerDown={(e) => startDrag(e, "col", i)}
          >
            <div className="mx-auto h-full w-0.5 bg-[var(--tool-primary)] opacity-60" />
          </div>
        ))}
        {/* 비율 줄 경계선 */}
        {rowMode === "fr" &&
          rowY.slice(1, -1).map((y, i) => (
            <div
              key={`r${i}`}
              title="끌어서 줄 높이 바꾸기"
              className="absolute left-0 z-10 cursor-row-resize touch-none"
              style={{ top: y - 5, height: 10, width: W }}
              onPointerDown={(e) => startDrag(e, "row", i)}
            >
              <div className="my-auto mt-[4px] h-0.5 w-full bg-[var(--tool-primary)] opacity-60" />
            </div>
          ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button disabled={shape.cols.length >= GRID_MAX_COLS} onClick={() => onChange(addColumn(shape, prefix))}>
          + 열
        </Button>
        <Button disabled={shape.cols.length <= 1} onClick={() => onChange(removeColumn(shape))}>
          − 오른쪽 열
        </Button>
        <Button
          disabled={shape.rows.length >= GRID_MAX_ROWS}
          onClick={() => onChange(addRow(shape, prefix, rowMode === "fr" ? 1 : 0))}
        >
          + 줄
        </Button>
        <Button disabled={shape.rows.length <= 1} onClick={() => onChange(removeRow(shape))}>
          − 아래 줄
        </Button>
        <span className="text-[11px] text-[var(--tool-ink-subtle)]">
          경계선을 끌어 {rowMode === "fr" ? "너비·높이" : "너비"}를 바꾸고, 칸을 눌러 합치거나 나눠요.
        </span>
      </div>

      {sel && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-2">
          <TextInput
            size="sm"
            value={shape.labels?.[sel.id] ?? sel.label}
            onChange={(e) => onChange({ ...shape, labels: { ...shape.labels, [sel.id]: e.target.value } })}
            placeholder="칸 이름"
            maxLength={20}
            aria-label="칸 이름"
            className="w-32 text-xs"
          />
          <Button disabled={!right} onClick={() => right && onChange(mergeCells(shape, sel.id, right.id))}>
            오른쪽과 합치기
          </Button>
          <Button disabled={!down} onClick={() => down && onChange(mergeCells(shape, sel.id, down.id))}>
            아래와 합치기
          </Button>
          <Button disabled={!merged} onClick={() => onChange(splitCell(shape, sel.id, prefix))}>
            나누기
          </Button>
          {rowMode === "px" && (
            <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-muted)]">
              이 줄 최소 높이
              <Range
                min={0}
                max={600}
                step={20}
                value={shape.rows[sel.r0] ?? 0}
                onChange={(e) =>
                  onChange({ ...shape, rows: shape.rows.map((h, i) => (i === sel.r0 ? Number(e.target.value) : h)) })
                }
              />
              <span className="w-12 font-mono">{shape.rows[sel.r0] ? `${shape.rows[sel.r0]}px` : "자동"}</span>
            </label>
          )}
          <span className="w-full text-[11px] text-[var(--tool-ink-subtle)]">
            합치면 옆 칸에 있던 위젯은 자유 배치로 돌아가요(되돌리기로 취소할 수 있어요).
          </span>
        </div>
      )}
    </div>
  );
}
