import type { DiaryFaceLayout, DiaryFaces, DiarySetting, GridShape, PageLayout } from "./types";
import { gridCells, validGridShape } from "./grid-shape";

/**
 * 펼친 다이어리(docs/features/page-types.md). 책 크기·면 배치·칸 이름 규칙을 방문자 화면과 편집 화면이 같이 쓴다.
 * 칸 이름은 왼쪽 면 L1·L2, 오른쪽 면 R1·R2 — 면 배치를 바꿔도 같은 번호 칸의 위젯이 따라간다.
 */

export const DIARY_WIDTH = 1040;
export const DIARY_HEIGHT_MIN = 480;
export const DIARY_HEIGHT_MAX = 900;
export const DIARY_DEFAULT: Required<Omit<DiarySetting, "faces">> = {
  height: 640,
  flip: "turn",
  binding: "rings",
  indexTabs: true,
};
/** 면 안쪽 여백(px). 가운데 접힌 쪽은 조금 더 띄운다. */
export const DIARY_FACE_PADDING = { outer: 40, inner: 52, top: 40, bottom: 44 };

export interface DiaryFaceDef {
  id: DiaryFaceLayout;
  label: string;
  /** CSS grid-template-rows. 칸 수 = 길이. */
  rows: string[];
  /** 칸 이름 뒤에 붙일 설명(위 칸·아래 칸 등). */
  slotLabels: string[];
}

export const DIARY_FACE_LAYOUTS: DiaryFaceDef[] = [
  { id: "free", label: "빈 면", rows: [], slotLabels: [] },
  { id: "full", label: "한 칸", rows: ["1fr"], slotLabels: ["면 전체"] },
  { id: "two", label: "위아래 2칸", rows: ["1fr", "1fr"], slotLabels: ["위 칸", "아래 칸"] },
  { id: "photo", label: "사진 + 글", rows: ["2fr", "1fr"], slotLabels: ["사진 칸", "글 칸"] },
];

export type DiarySide = "left" | "right";

export function diaryFaceDef(id: DiaryFaceLayout | undefined): DiaryFaceDef {
  return DIARY_FACE_LAYOUTS.find((f) => f.id === id) ?? DIARY_FACE_LAYOUTS[0];
}

/** 펼친 다이어리 타입이면 그 설정(기본값 채움), 아니면 null. */
export function activeDiary(layout: PageLayout | undefined): (typeof DIARY_DEFAULT & DiarySetting) | null {
  return layout?.type === "diary" ? { ...DIARY_DEFAULT, ...layout.diary } : null;
}

/** 그 장의 면 배치(직접 짠 칸 모양 포함). */
export function facesOf(setting: DiarySetting, tabId: string): DiaryFaces & Record<DiarySide, DiaryFaceLayout> {
  const f = setting.faces?.[tabId];
  return { ...f, left: f?.left ?? "free", right: f?.right ?? "free" };
}

/** 면 칸 이름 앞부분(왼쪽 L1·L2…, 오른쪽 R1·R2…). */
export function facePrefix(side: DiarySide): string {
  return side === "left" ? "L" : "R";
}

/** 면 배치를 칸 모양으로(직접 짜기 출발점). 빈 면이면 한 칸짜리. */
export function faceLayoutShape(id: DiaryFaceLayout, side: DiarySide): GridShape {
  const def = diaryFaceDef(id);
  const prefix = facePrefix(side);
  if (def.rows.length === 0)
    return { cols: [1], rows: [1], areas: [[`${prefix}1`]], labels: { [`${prefix}1`]: "면 전체" } };
  return {
    cols: [1],
    rows: def.rows.map((r) => parseFloat(r) || 1),
    areas: def.rows.map((_, i) => [`${prefix}${i + 1}`]),
    labels: Object.fromEntries(def.slotLabels.map((label, i) => [`${prefix}${i + 1}`, label])),
  };
}

/** 그 면의 칸 모양 — 직접 짠 모양이 있으면 그것, 빈 면이면 null. */
export function faceShape(
  setting: DiarySetting,
  tabId: string,
  side: DiarySide,
): { custom: boolean; shape: GridShape | null } {
  const faces = facesOf(setting, tabId);
  const custom = validGridShape(side === "left" ? faces.leftGrid : faces.rightGrid);
  if (custom) return { custom: true, shape: custom };
  return { custom: false, shape: faces[side] === "free" ? null : faceLayoutShape(faces[side], side) };
}

/** 그 장에서 켜져 있는 칸들(왼쪽 면 → 오른쪽 면, 위 → 아래). */
export function diarySlots(setting: DiarySetting, tabId: string): { id: string; side: DiarySide; label: string }[] {
  return (["left", "right"] as const).flatMap((side) => {
    const shape = faceShape(setting, tabId, side).shape;
    if (!shape) return [];
    // 다른 면 이름(L·R)이 섞여 들어온 저장 데이터는 무시한다.
    return gridCells(shape)
      .filter((c) => c.id.startsWith(facePrefix(side)))
      .map((c) => ({ id: c.id, side, label: `${side === "left" ? "왼쪽" : "오른쪽"} 면 · ${c.label}` }));
  });
}
