"use client";

import type { DiaryFaceLayout, DiaryFaces, DiaryFlip, DiarySetting, GridShape } from "@/lib/layout/types";
import {
  DIARY_DEFAULT,
  DIARY_FACE_LAYOUTS,
  DIARY_HEIGHT_MAX,
  DIARY_HEIGHT_MIN,
  facesOf,
  facePrefix,
  faceLayoutShape,
  faceShape,
  type DiarySide,
} from "@/lib/layout/diary";
import { FACE_TEMPLATE_PREFIX, renamePrefix } from "@/lib/layout/my-templates";
import { GridShapeEditor } from "../GridShapeEditor";
import { MyTemplateBar } from "../MyTemplateBar";
import type { PageTypeSettingsProps } from "./shared";
import { Checkbox, ChoiceButton, Range } from "@/components/tool";

const FLIP_OPTIONS: { id: DiaryFlip; label: string }[] = [
  { id: "turn", label: "책장 넘김" },
  { id: "slide", label: "밀기" },
  { id: "fade", label: "서서히" },
  { id: "none", label: "없음" },
];
const BINDING_OPTIONS: { id: NonNullable<DiarySetting["binding"]>; label: string }[] = [
  { id: "rings", label: "링" },
  { id: "stitch", label: "바느질" },
  { id: "none", label: "없음" },
];

/** 펼친 다이어리 설정: 이 장의 면 배치(직접 짜기 포함)·책 높이·넘김 효과·가운데 장식·책갈피 탭. */
export function DiarySettings({ pageLayout, onChange, currentTabId, currentTabLabel, myTemplates }: PageTypeSettingsProps) {
  const diary = { ...DIARY_DEFAULT, ...pageLayout?.diary };
  const faces = facesOf(diary, currentTabId);
  function setDiary(patch: Partial<DiarySetting>) {
    onChange({ ...pageLayout, diary: { ...pageLayout?.diary, ...patch } });
  }
  /** 면 배치를 고르면 그 면의 직접 짠 모양은 지운다. */
  function setFace(side: DiarySide, layout: DiaryFaceLayout) {
    setFaces({ ...faces, [side]: layout, [side === "left" ? "leftGrid" : "rightGrid"]: undefined });
  }
  function setFaceGrid(side: DiarySide, grid: GridShape) {
    setFaces({ ...faces, [side === "left" ? "leftGrid" : "rightGrid"]: grid });
  }
  function setFaces(next: DiaryFaces) {
    setDiary({ faces: { ...pageLayout?.diary?.faces, [currentTabId]: next } });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-[var(--tool-surface-1)] p-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-xs text-[var(--tool-ink-muted)]">
          이 장{currentTabLabel ? `(${currentTabLabel})` : ""}의 면
        </span>
        {(["left", "right"] as const).map((side) => (
          <div key={side} className="flex items-center gap-1.5">
            <span className="text-xs text-[var(--tool-ink-subtle)]">{side === "left" ? "왼쪽" : "오른쪽"}</span>
            {DIARY_FACE_LAYOUTS.map((f) => (
              <ChoiceButton
                selected={!faceShape(diary, currentTabId, side).custom && faces[side] === f.id}
                pill
                key={f.id}
                onClick={() => setFace(side, f.id)}
              >
                {f.label}
              </ChoiceButton>
            ))}
            <ChoiceButton
              selected={faceShape(diary, currentTabId, side).custom}
              pill
              title="지금 면 배치에서 출발해 칸을 나누고 합치고 크기를 바꿔요"
              onClick={() =>
                !faceShape(diary, currentTabId, side).custom &&
                setFaceGrid(side, faceLayoutShape(faces[side], side))
              }
            >
              ✎ 직접
            </ChoiceButton>
          </div>
        ))}
      </div>
      {(["left", "right"] as const).map((side) => {
        const { custom, shape } = faceShape(diary, currentTabId, side);
        return (
          <MyTemplateBar
            key={side}
            kind="diaryFace"
            label={`${side === "left" ? "왼쪽" : "오른쪽"} 면 내 템플릿`}
            store={myTemplates}
            current={
              custom && shape
                ? { kind: "diaryFace", shape: renamePrefix(shape, facePrefix(side), FACE_TEMPLATE_PREFIX) }
                : null
            }
            onApply={(t) =>
              t.shape && setFaceGrid(side, renamePrefix(t.shape, FACE_TEMPLATE_PREFIX, facePrefix(side)))
            }
          />
        );
      })}
      {(["left", "right"] as const).some((side) => faceShape(diary, currentTabId, side).custom) && (
        <div className="flex flex-wrap gap-6">
          {(["left", "right"] as const).map((side) => {
            const { custom, shape } = faceShape(diary, currentTabId, side);
            return custom && shape ? (
              <GridShapeEditor
                key={side}
                title={`${side === "left" ? "왼쪽" : "오른쪽"} 면 칸 모양`}
                shape={shape}
                onChange={(grid) => setFaceGrid(side, grid)}
                rowMode="fr"
                prefix={facePrefix(side)}
              />
            ) : null;
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex min-w-[220px] items-center gap-2 text-xs text-[var(--tool-ink-subtle)]">
          책 높이
          <Range
            min={DIARY_HEIGHT_MIN}
            max={DIARY_HEIGHT_MAX}
            step={10}
            value={diary.height}
            onChange={(e) => setDiary({ height: Number(e.target.value) })}
            className="flex-grow"
          />
          <span className="w-12 shrink-0 text-right font-mono">{diary.height}px</span>
        </label>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">넘김</span>
          {FLIP_OPTIONS.map((o) => (
            <ChoiceButton
              selected={diary.flip === o.id}
              pill
              key={o.id}
              onClick={() => setDiary({ flip: o.id })}
            >
              {o.label}
            </ChoiceButton>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">가운데</span>
          {BINDING_OPTIONS.map((o) => (
            <ChoiceButton
              selected={diary.binding === o.id}
              pill
              key={o.id}
              onClick={() => setDiary({ binding: o.id })}
            >
              {o.label}
            </ChoiceButton>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
          <Checkbox
            checked={diary.indexTabs}
            onChange={(e) => setDiary({ indexTabs: e.target.checked })}
          />
          책갈피 탭
        </label>
      </div>
      <span className="text-[11px] leading-relaxed text-[var(--tool-ink-subtle)]">
        위 &ldquo;편집할 장&rdquo;에서 장을 고르고 &ldquo;+ 장 추가&rdquo;로 늘려요. 면을 칸으로 나누면 위젯을 칸에
        넣을 수 있고, 책 위 어디든 자유 배치도 돼요. 휴대폰에서는 장이 탭으로 보여요.
      </span>
    </div>
  );
}
