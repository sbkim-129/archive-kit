import type { EditorialSetting, EditorialTemplateId, GridShape, PageLayout } from "./types";
import { gridCells, validGridShape } from "./grid-shape";

/**
 * 에디토리얼(잡지·신문 지면) 템플릿(docs/features/page-types.md). 칸 이름은 템플릿과 상관없이 ed1, ed2…로 같아서
 * 템플릿을 바꿔도 같은 번호 칸의 위젯은 그대로 따라간다(새 템플릿에 없는 번호면 자유 배치로 돌아간다).
 */

export interface EditorialSlot {
  id: string;
  label: string;
}

export interface EditorialTemplate {
  id: EditorialTemplateId;
  label: string;
  description: string;
  /** CSS grid-template-columns. */
  columns: string;
  /** CSS grid-template-areas의 줄들(칸 이름). */
  rows: string[];
  /** 칸 목록(휴대폰에서 쌓이는 순서). */
  slots: EditorialSlot[];
}

export const EDITORIAL_TEMPLATES: EditorialTemplate[] = [
  {
    id: "cover",
    label: "표지형",
    description: "큰 표제 · 대표 이미지 · 아래 두 칸",
    columns: "1fr 1fr",
    rows: ["ed1 ed1", "ed2 ed2", "ed3 ed4"],
    slots: [
      { id: "ed1", label: "표제" },
      { id: "ed2", label: "대표 이미지" },
      { id: "ed3", label: "왼쪽 칸" },
      { id: "ed4", label: "오른쪽 칸" },
    ],
  },
  {
    id: "newspaper",
    label: "신문 3단",
    description: "제호 · 칼럼 세 개",
    columns: "1fr 1fr 1fr",
    rows: ["ed1 ed1 ed1", "ed2 ed3 ed4"],
    slots: [
      { id: "ed1", label: "제호" },
      { id: "ed2", label: "칼럼 1" },
      { id: "ed3", label: "칼럼 2" },
      { id: "ed4", label: "칼럼 3" },
    ],
  },
  {
    id: "photo",
    label: "큰 사진 + 캡션",
    description: "넓은 사진 · 옆 캡션 · 아래 칸",
    columns: "2fr 1fr",
    rows: ["ed1 ed2", "ed3 ed3"],
    slots: [
      { id: "ed1", label: "사진" },
      { id: "ed2", label: "캡션" },
      { id: "ed3", label: "하단" },
    ],
  },
];

export const EDITORIAL_DEFAULT: EditorialSetting = { template: "cover", width: 100, paper: false, rules: true };
export const EDITORIAL_WIDTH_OPTIONS = [100, 88, 76];
/** 칸 사이 간격(px). */
export const EDITORIAL_GAP = { column: 24, row: 24 };

/** 에디토리얼 타입이면 그 설정(기본값 채움), 아니면 null. */
export function activeEditorial(layout: PageLayout | undefined): EditorialSetting | null {
  return layout?.type === "editorial" ? { ...EDITORIAL_DEFAULT, ...layout.editorial } : null;
}

export function editorialTemplate(id: EditorialTemplateId | undefined): EditorialTemplate {
  return EDITORIAL_TEMPLATES.find((t) => t.id === id) ?? EDITORIAL_TEMPLATES[0];
}

/** 지면 칸 이름 앞부분. */
export const EDITORIAL_SLOT_PREFIX = "ed";

/** 템플릿을 칸 모양으로(직접 짜기를 시작할 때 출발점). 줄은 내용만큼(최소 높이 0). */
export function templateShape(template: EditorialTemplate): GridShape {
  return {
    cols: template.columns.split(/\s+/).map((c) => parseFloat(c) || 1),
    rows: template.rows.map(() => 0),
    areas: template.rows.map((row) => row.split(/\s+/)),
    labels: Object.fromEntries(template.slots.map((s) => [s.id, s.label])),
  };
}

/** 지금 지면의 칸 모양 — 직접 짠 모양이 있으면 그것, 아니면 고른 템플릿. */
export function editorialShape(setting: EditorialSetting): { custom: boolean; shape: GridShape } {
  const custom = validGridShape(setting.custom);
  return custom
    ? { custom: true, shape: custom }
    : { custom: false, shape: templateShape(editorialTemplate(setting.template)) };
}

/** 지면 칸 목록(휴대폰에서 쌓이는 순서). */
export function editorialSlots(setting: EditorialSetting): EditorialSlot[] {
  return gridCells(editorialShape(setting).shape).map((c) => ({ id: c.id, label: c.label }));
}
