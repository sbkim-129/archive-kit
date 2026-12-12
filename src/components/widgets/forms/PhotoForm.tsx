"use client";

import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { WidgetChromeFields } from "./fields";
import { EntryImageField } from "./ImageFields";
import { ASPECT_OPTIONS } from "../PhotoWidget";
import type { PhotoFrame, PhotoEntry, PhotoConfig } from "../PhotoWidget";
import { Button, Checkbox, Field, Range, Segmented, TextInput } from "@/components/tool";

const FRAME_OPTIONS: { id: PhotoFrame; label: string }[] = [
  { id: "polaroid", label: "폴라로이드" },
  { id: "film", label: "필름" },
  { id: "tape", label: "마스킹테이프" },
  { id: "rounded", label: "둥근 모서리" },
  { id: "none", label: "틀 없음" },
];

function ChipRow<T extends string>({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onPick: (id: T) => void;
}) {
  return (
    <Field as="div">
      {label}
      <Segmented options={options} value={value} onChange={onPick} size="sm" fill={false} buttonClassName="px-2.5" />
    </Field>
  );
}

export function PhotoConfigForm({ config, onChange }: WidgetConfigFormProps<PhotoConfig>) {
  const entries = config.entries ?? [];
  const set = (patch: Partial<PhotoConfig>) => onChange({ ...config, ...patch });

  function updateEntry(id: string, patch: Partial<PhotoEntry>) {
    set({ entries: entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  }
  function moveEntry(id: string, direction: -1 | 1) {
    const i = entries.findIndex((e) => e.id === id);
    const to = i + direction;
    if (i < 0 || to < 0 || to >= entries.length) return;
    const next = [...entries];
    [next[i], next[to]] = [next[to], next[i]];
    set({ entries: next });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {entries.map((entry, i) => (
          <div key={entry.id} className="flex flex-col gap-1.5 rounded-lg border border-[var(--tool-hairline)] p-2.5">
            <EntryImageField
              entry={entry}
              onChange={(patch) => updateEntry(entry.id, patch)}
              size={48}
              uploadLabel="사진 올리기"
            />
            <div className="flex items-center gap-1.5">
              <TextInput
                value={entry.caption ?? ""}
                onChange={(e) => updateEntry(entry.id, { caption: e.target.value || undefined })}
                placeholder="캡션(날짜·한 줄 설명, 선택)"
                className="min-w-0 flex-grow"
              />
              {entries.length > 1 && (
                <>
                  <button
                    type="button"
                    title="앞으로"
                    disabled={i === 0}
                    onClick={() => moveEntry(entry.id, -1)}
                    className="h-9 w-7 shrink-0 text-xs text-[var(--tool-ink-subtle)] disabled:opacity-30"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    title="뒤로"
                    disabled={i === entries.length - 1}
                    onClick={() => moveEntry(entry.id, 1)}
                    className="h-9 w-7 shrink-0 text-xs text-[var(--tool-ink-subtle)] disabled:opacity-30"
                  >
                    ▼
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => set({ entries: entries.filter((e) => e.id !== entry.id) })}
                className="shrink-0 text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
              >
                삭제
              </button>
            </div>
          </div>
        ))}
        <Button onClick={() => set({ entries: [...entries, { id: crypto.randomUUID() }] })} size="md">
          + 사진 추가
        </Button>
      </div>

      <ChipRow
        label="틀"
        options={FRAME_OPTIONS}
        value={config.frame ?? "polaroid"}
        onPick={(frame) => set({ frame })}
      />
      <ChipRow
        label="사진 비율"
        options={ASPECT_OPTIONS}
        value={config.aspect ?? "square"}
        onPick={(aspect) => set({ aspect })}
      />
      {(config.aspect ?? "square") !== "original" && (
        <ChipRow
          label="맞춤 방식"
          options={[
            { id: "cover" as const, label: "꽉 채우기" },
            { id: "contain" as const, label: "전체 보이기" },
          ]}
          value={config.imageFit ?? "cover"}
          onPick={(imageFit) => set({ imageFit })}
        />
      )}
      {entries.length > 1 && (
        <ChipRow
          label="여러 장일 때"
          options={[
            { id: "row" as const, label: "나란히" },
            { id: "slide" as const, label: "한 장씩 넘기기" },
          ]}
          value={config.layout ?? "row"}
          onPick={(layout) => set({ layout })}
        />
      )}
      <Field inline>
        사진 크기
        <Range
          min={15}
          max={100}
          value={config.tileWidthPercent ?? 100}
          onChange={(e) => set({ tileWidthPercent: Number(e.target.value) })}
          className="flex-grow"
        />
        <span className="w-10 shrink-0 text-right font-mono text-xs">{config.tileWidthPercent ?? 100}%</span>
      </Field>
      {entries.length > 1 && (config.layout ?? "row") === "row" && (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--tool-ink-muted)]">
          <Checkbox checked={Boolean(config.tilt)} onChange={(e) => set({ tilt: e.target.checked })} />
          사진을 번갈아 살짝 기울이기
        </label>
      )}

      <WidgetChromeFields value={config} onChange={(patch) => set(patch)} fields={["background"]} />
    </div>
  );
}
