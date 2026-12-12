import type { DesktopCellDef, GridShape, MyLayoutTemplate, MyTemplateKind } from "./types";
import { validGridShape } from "./grid-shape";

/**
 * "내 템플릿"(docs/features/page-types.md) — 직접 짠 칸 모양을 이름 붙여 저장해 다른 페이지에서도 고른다.
 * 다이어리 면 모양은 칸 이름 앞부분을 F로 바꿔 저장하고, 쓸 때 그 면(L·R)으로 바꾼다.
 */

export const MY_TEMPLATES_MAX = 60;
export const MY_TEMPLATE_NAME_MAX = 30;
/** 다이어리 면 템플릿의 칸 이름 앞부분. */
export const FACE_TEMPLATE_PREFIX = "F";

/** 칸 이름 앞부분 바꾸기(L1 → F1 → R1). */
export function renamePrefix(shape: GridShape, from: string, to: string): GridShape {
  const rename = (id: string) => (id.startsWith(from) ? to + id.slice(from.length) : id);
  return {
    ...shape,
    areas: shape.areas.map((row) => row.map(rename)),
    labels: shape.labels && Object.fromEntries(Object.entries(shape.labels).map(([id, label]) => [rename(id), label])),
  };
}

function validCells(cells: unknown): DesktopCellDef[] | null {
  if (!Array.isArray(cells) || cells.length > 24) return null;
  const ok = cells.every(
    (c) =>
      c &&
      typeof c.id === "string" &&
      /^[A-Za-z0-9]{1,12}$/.test(c.id) &&
      [c.left, c.top, c.width, c.height].every((n) => typeof n === "number" && Number.isFinite(n)) &&
      (c.label === undefined || (typeof c.label === "string" && c.label.length <= 40)),
  );
  return ok ? (cells as DesktopCellDef[]) : null;
}

const KINDS: MyTemplateKind[] = ["editorial", "diaryFace", "desktop"];

/** 저장 요청으로 받은 목록을 검사한다. 하나라도 이상하면 null. */
export function validTemplates(value: unknown): MyLayoutTemplate[] | null {
  if (!Array.isArray(value) || value.length > MY_TEMPLATES_MAX) return null;
  const out: MyLayoutTemplate[] = [];
  for (const t of value) {
    if (!t || typeof t.id !== "string" || !/^[A-Za-z0-9-]{1,40}$/.test(t.id)) return null;
    if (typeof t.name !== "string" || !t.name.trim() || t.name.length > MY_TEMPLATE_NAME_MAX) return null;
    if (!KINDS.includes(t.kind)) return null;
    if (t.kind === "desktop") {
      const cells = validCells(t.cells);
      if (!cells) return null;
      out.push({ id: t.id, name: t.name.trim(), kind: t.kind, cells });
    } else {
      const shape = validGridShape(t.shape);
      if (!shape) return null;
      out.push({ id: t.id, name: t.name.trim(), kind: t.kind, shape });
    }
  }
  return out;
}
