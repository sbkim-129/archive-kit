import type { GridShape } from "./types";

/**
 * 직접 짜는 칸 모양(docs/features/page-types.md "칸 모양 바꾸기"). 에디토리얼 지면과 다이어리 면이 같이 쓴다.
 * - cols: 열 너비 비율(fr). rows: 줄 크기 — 에디토리얼은 최소 높이(px, 0이면 내용만큼), 다이어리 면은 비율(fr).
 * - areas[줄][열] = 칸 이름. 같은 이름은 직사각형으로 붙어 있어야 한다(합친 칸).
 * 칸 이름은 한 번 정해지면 바뀌지 않아서, 열·줄을 늘리거나 칸을 합치고 나눠도 남아 있는 칸의 위젯은 그대로 따라간다.
 */

export const GRID_MAX_COLS = 6;
export const GRID_MAX_ROWS = 8;
export const GRID_MIN_FR = 0.2;

export interface GridCell {
  id: string;
  label: string;
  /** 차지하는 줄·열(0부터, 끝 포함). */
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

/** 칸 목록(위→아래, 왼쪽→오른쪽 처음 나오는 순서 — 휴대폰에서 쌓이는 순서). */
export function gridCells(shape: GridShape): GridCell[] {
  const map = new Map<string, GridCell>();
  shape.areas.forEach((row, r) =>
    row.forEach((id, c) => {
      const cell = map.get(id);
      if (!cell) map.set(id, { id, label: shape.labels?.[id] ?? defaultLabel(id), r0: r, c0: c, r1: r, c1: c });
      else {
        cell.r0 = Math.min(cell.r0, r);
        cell.c0 = Math.min(cell.c0, c);
        cell.r1 = Math.max(cell.r1, r);
        cell.c1 = Math.max(cell.c1, c);
      }
    }),
  );
  return [...map.values()].sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0);
}

function defaultLabel(id: string): string {
  const n = id.match(/(\d+)$/)?.[1];
  return n ? `칸 ${n}` : id;
}

/** 저장된 칸 모양이 쓸 만한지(크기가 맞고, 같은 이름이 직사각형인지). 아니면 null — 템플릿으로 돌아간다. */
export function validGridShape(shape: GridShape | undefined): GridShape | null {
  if (!shape || !Array.isArray(shape.cols) || !Array.isArray(shape.rows) || !Array.isArray(shape.areas)) return null;
  const C = shape.cols.length;
  const R = shape.rows.length;
  if (C < 1 || C > GRID_MAX_COLS || R < 1 || R > GRID_MAX_ROWS || shape.areas.length !== R) return null;
  if (
    shape.areas.some(
      (row) =>
        !Array.isArray(row) ||
        row.length !== C ||
        row.some((id) => typeof id !== "string" || !/^[A-Za-z0-9]{1,12}$/.test(id)),
    )
  )
    return null;
  for (const cell of gridCells(shape)) {
    for (let r = cell.r0; r <= cell.r1; r++)
      for (let c = cell.c0; c <= cell.c1; c++) if (shape.areas[r][c] !== cell.id) return null;
  }
  return shape;
}

/** CSS grid-template-areas 값. */
export function gridTemplateAreas(shape: GridShape): string {
  return shape.areas.map((row) => `"${row.join(" ")}"`).join(" ");
}

/** 이 칸이 맨 왼쪽 열에서 시작하는지 / 맨 위 줄에 있는지(구분선을 바깥쪽에 긋지 않으려고). */
export function cellAtFirstColumn(shape: GridShape, id: string): boolean {
  return shape.areas.some((row) => row[0] === id);
}
export function cellInFirstRow(shape: GridShape, id: string): boolean {
  return shape.areas[0].includes(id);
}

/** 새 칸 이름: prefix + (지금 가장 큰 번호 + 1). taken에 든 이름(다른 곳에서 쓰는 칸)도 피한다. */
export function nextCellId(shape: GridShape, prefix: string, taken: string[] = []): string {
  const nums = [...shape.areas.flat(), ...taken]
    .filter((id) => id.startsWith(prefix))
    .map((id) => Number(id.slice(prefix.length)) || 0);
  return `${prefix}${Math.max(0, ...nums) + 1}`;
}

function cellOf(shape: GridShape, id: string): GridCell | undefined {
  return gridCells(shape).find((c) => c.id === id);
}

function dropLabels(shape: GridShape): GridShape {
  if (!shape.labels) return shape;
  const ids = new Set(shape.areas.flat());
  return { ...shape, labels: Object.fromEntries(Object.entries(shape.labels).filter(([id]) => ids.has(id))) };
}

/** 오른쪽 칸과 합칠 수 있는 칸(높이가 같고 바로 붙어 있을 때). */
export function rightNeighbor(shape: GridShape, id: string): GridCell | null {
  const a = cellOf(shape, id);
  if (!a || a.c1 + 1 >= shape.cols.length) return null;
  const b = cellOf(shape, shape.areas[a.r0][a.c1 + 1]);
  return b && b.r0 === a.r0 && b.r1 === a.r1 && b.c0 === a.c1 + 1 ? b : null;
}
export function downNeighbor(shape: GridShape, id: string): GridCell | null {
  const a = cellOf(shape, id);
  if (!a || a.r1 + 1 >= shape.rows.length) return null;
  const b = cellOf(shape, shape.areas[a.r1 + 1][a.c0]);
  return b && b.c0 === a.c0 && b.c1 === a.c1 && b.r0 === a.r1 + 1 ? b : null;
}

/** 칸 합치기: 이웃 칸 자리를 이 칸 이름으로 덮는다(이웃 칸에 있던 위젯은 자유 배치로 돌아간다). */
export function mergeCells(shape: GridShape, id: string, otherId: string): GridShape {
  return dropLabels({ ...shape, areas: shape.areas.map((row) => row.map((x) => (x === otherId ? id : x))) });
}

/** 합친 칸 나누기: 한 칸씩으로. 왼쪽 위 한 칸은 원래 이름(위젯 그대로), 나머지는 새 이름. */
export function splitCell(shape: GridShape, id: string, prefix: string, taken: string[] = []): GridShape {
  const cell = cellOf(shape, id);
  if (!cell) return shape;
  let next: GridShape = { ...shape, areas: shape.areas.map((row) => [...row]) };
  for (let r = cell.r0; r <= cell.r1; r++)
    for (let c = cell.c0; c <= cell.c1; c++) {
      if (r === cell.r0 && c === cell.c0) continue;
      const newId = nextCellId(next, prefix, taken);
      next.areas[r][c] = newId;
      next = { ...next, areas: next.areas };
    }
  return next;
}

/** 열을 오른쪽 끝에 하나 더(줄마다 새 칸). */
export function addColumn(shape: GridShape, prefix: string, taken: string[] = []): GridShape {
  if (shape.cols.length >= GRID_MAX_COLS) return shape;
  let next: GridShape = { ...shape, cols: [...shape.cols, 1], areas: shape.areas.map((row) => [...row]) };
  for (const row of next.areas) {
    row.push(nextCellId(next, prefix, taken));
    next = { ...next };
  }
  return next;
}
/** 맨 오른쪽 열 빼기(그 열에만 있던 칸은 사라지고, 걸쳐 있던 칸은 좁아진다). */
export function removeColumn(shape: GridShape): GridShape {
  if (shape.cols.length <= 1) return shape;
  return dropLabels({ ...shape, cols: shape.cols.slice(0, -1), areas: shape.areas.map((row) => row.slice(0, -1)) });
}
/** 줄을 맨 아래에 하나 더(열마다 새 칸). size: 새 줄 크기. */
export function addRow(shape: GridShape, prefix: string, size: number, taken: string[] = []): GridShape {
  if (shape.rows.length >= GRID_MAX_ROWS) return shape;
  const row: string[] = [];
  let next: GridShape = { ...shape, rows: [...shape.rows, size], areas: [...shape.areas, row] };
  for (let c = 0; c < shape.cols.length; c++) {
    row.push(nextCellId(next, prefix, taken));
    next = { ...next };
  }
  return next;
}
export function removeRow(shape: GridShape): GridShape {
  if (shape.rows.length <= 1) return shape;
  return dropLabels({ ...shape, rows: shape.rows.slice(0, -1), areas: shape.areas.slice(0, -1) });
}

/** 열(또는 비율 줄) 경계를 옮긴다 — 이웃한 두 값의 합은 그대로 두고 나눈다. */
export function moveBoundary(sizes: number[], index: number, delta: number, min = GRID_MIN_FR): number[] {
  const a = sizes[index];
  const b = sizes[index + 1];
  if (a === undefined || b === undefined) return sizes;
  const na = Math.min(a + b - min, Math.max(min, a + delta));
  const next = [...sizes];
  next[index] = Math.round(na * 100) / 100;
  next[index + 1] = Math.round((a + b - na) * 100) / 100;
  return next;
}
