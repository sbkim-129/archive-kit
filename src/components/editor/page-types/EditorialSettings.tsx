"use client";

import type { EditorialSetting } from "@/lib/layout/types";
import {
  EDITORIAL_DEFAULT,
  EDITORIAL_SLOT_PREFIX,
  EDITORIAL_TEMPLATES,
  editorialTemplate,
  templateShape,
  EDITORIAL_WIDTH_OPTIONS,
  type EditorialTemplate,
} from "@/lib/layout/editorial";
import { validGridShape } from "@/lib/layout/grid-shape";
import { GridShapeEditor } from "../GridShapeEditor";
import { MyTemplateBar } from "../MyTemplateBar";
import type { PageTypeSettingsProps } from "./shared";
import { Checkbox, ChoiceButton } from "@/components/tool";

/** 템플릿 고르기 버튼 안의 작은 지면 그림. */
function TemplateThumb({ template }: { template: EditorialTemplate }) {
  return (
    <div
      className="h-10 w-16 shrink-0 gap-[2px]"
      style={{
        display: "grid",
        gridTemplateColumns: template.columns,
        gridTemplateAreas: template.rows.map((row) => `"${row}"`).join(" "),
      }}
    >
      {template.slots.map((slot, i) => (
        <div
          key={slot.id}
          className="rounded-[2px]"
          style={{
            gridArea: slot.id,
            backgroundColor: i === 0 ? "var(--tool-primary)" : "var(--tool-ink-subtle)",
            opacity: i === 0 ? 0.8 : 0.45,
          }}
        />
      ))}
    </div>
  );
}

/** 에디토리얼 설정: 지면 템플릿·직접 짜기·지면 폭·배경·구분선. */
export function EditorialSettings({ pageLayout, onChange, myTemplates }: PageTypeSettingsProps) {
  const editorial: EditorialSetting = { ...EDITORIAL_DEFAULT, ...pageLayout?.editorial };
  const editorialCustom = validGridShape(editorial.custom);
  function setEditorial(patch: Partial<EditorialSetting>) {
    onChange({ ...pageLayout, editorial: { ...editorial, ...patch } });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-[var(--tool-surface-1)] p-3">
      <div className="flex flex-wrap gap-2">
        {EDITORIAL_TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setEditorial({ template: t.id, custom: undefined })}
            className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left ${
              !editorialCustom && editorial.template === t.id
                ? "border-[var(--tool-primary)] bg-[var(--tool-surface-2)]"
                : "border-[var(--tool-hairline)] hover:border-[var(--tool-ink-subtle)]"
            }`}
          >
            <TemplateThumb template={t} />
            <span className="flex flex-col">
              <span className="text-xs font-medium text-[var(--tool-ink)]">{t.label}</span>
              <span className="text-[11px] text-[var(--tool-ink-subtle)]">{t.description}</span>
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() =>
            !editorialCustom && setEditorial({ custom: templateShape(editorialTemplate(editorial.template)) })
          }
          title="지금 템플릿에서 출발해 칸을 늘리고 합치고 너비를 바꿔요"
          className={`flex items-center gap-2.5 rounded-lg border border-dashed px-3 py-2 text-left ${
            editorialCustom
              ? "border-[var(--tool-primary)] bg-[var(--tool-surface-2)]"
              : "border-[var(--tool-hairline)] hover:border-[var(--tool-ink-subtle)]"
          }`}
        >
          <span className="flex flex-col">
            <span className="text-xs font-medium text-[var(--tool-ink)]">✎ 직접 짜기</span>
            <span className="text-[11px] text-[var(--tool-ink-subtle)]">
              {editorialCustom ? "내가 짠 칸 모양" : "지금 템플릿에서 시작"}
            </span>
          </span>
        </button>
      </div>
      <MyTemplateBar
        kind="editorial"
        store={myTemplates}
        current={editorialCustom ? { kind: "editorial", shape: editorialCustom } : null}
        onApply={(t) => t.shape && setEditorial({ custom: t.shape })}
      />
      {editorialCustom && (
        <GridShapeEditor
          shape={editorialCustom}
          onChange={(custom) => setEditorial({ custom })}
          rowMode="px"
          prefix={EDITORIAL_SLOT_PREFIX}
        />
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">지면 폭</span>
          {EDITORIAL_WIDTH_OPTIONS.map((w) => (
            <ChoiceButton
              selected={(editorial.width ?? 100) === w}
              pill
              key={w}
              onClick={() => setEditorial({ width: w })}
            >
              {w === 100 ? "꽉" : `${w}%`}
            </ChoiceButton>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
          <Checkbox
            checked={editorial.paper ?? false}
            onChange={(e) => setEditorial({ paper: e.target.checked })}
          />
          지면 배경
        </label>
        <label className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
          <Checkbox
            checked={editorial.rules ?? true}
            onChange={(e) => setEditorial({ rules: e.target.checked })}
          />
          칸 구분선
        </label>
      </div>
      <span className="text-[11px] leading-relaxed text-[var(--tool-ink-subtle)]">
        위젯 위 &ldquo;⠿ 끌어서 칸에 넣기&rdquo; 손잡이를 칸에 놓거나, 빈 칸의 &ldquo;+ 위젯 추가&rdquo;로 바로
        만들어요. 칸에 든 위젯은 끌어서 다른 칸(자리 바꾸기)이나 빈 곳(꺼내기)으로 옮겨요. 지면을 좁히면 양옆 여백에
        스티커·위젯을 자유롭게 둘 수 있어요.
      </span>
    </div>
  );
}
