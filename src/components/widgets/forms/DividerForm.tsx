import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import type { DividerConfig } from "../DividerWidget";
import { Field, Range, Select } from "@/components/tool";

const STYLE_OPTIONS: { id: NonNullable<DividerConfig["style"]>; label: string }[] = [
  { id: "solid", label: "실선" },
  { id: "dashed", label: "파선" },
  { id: "dotted", label: "점선" },
];

export function DividerConfigForm({ config, onChange }: WidgetConfigFormProps<DividerConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <Field>
        선 모양
        <Select
          value={config.style ?? "solid"}
          onChange={(e) => onChange({ ...config, style: e.target.value as DividerConfig["style"] })}
        >
          {STYLE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field inline>
        <span className="w-14 shrink-0">굵기</span>
        <Range
          min={1}
          max={8}
          value={config.thickness ?? 1}
          onChange={(e) => onChange({ ...config, thickness: Number(e.target.value) })}
          className="flex-grow"
        />
        <span className="w-10 shrink-0 font-mono text-xs">{config.thickness ?? 1}px</span>
      </Field>
      <Field inline as="div">
        <span className="w-14 shrink-0">색</span>
        <input
          type="color"
          value={config.color || "#c8c4bb"}
          onChange={(e) => onChange({ ...config, color: e.target.value })}
          className="h-7 w-7 cursor-pointer rounded border border-[var(--tool-hairline-strong,#34343a)] bg-transparent p-0"
        />
        <button
          type="button"
          onClick={() => onChange({ ...config, color: undefined })}
          className="text-xs text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
        >
          테마 기본색으로
        </button>
      </Field>
    </div>
  );
}
