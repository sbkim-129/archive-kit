"use client";

import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { type ViewPresetFilter } from "@/lib/widgets/view-preset";
import { HORIZONTAL_TIMELINE_ITEM_WIDTH } from "../view-templates";
import { ViewFilterFields } from "./ViewFilterFields";
import { WidgetChromeFields } from "./fields";
import { EntryImageField } from "./ImageFields";
import type { TimelineOrientation, TimelineMode, TimelineManualEntry, TimelineConfig } from "../TimelineWidget";
import { Button, ChoiceButton, Field, Range, TextInput } from "@/components/tool";

const MODE_OPTIONS: { id: TimelineMode; label: string }[] = [
  { id: "preset", label: "글에서 자동으로" },
  { id: "manual", label: "손으로 입력" },
];

const ORIENTATION_OPTIONS: { id: TimelineOrientation; label: string }[] = [
  { id: "vertical", label: "세로" },
  { id: "horizontal", label: "가로" },
];

export function TimelineConfigForm({ config, data, onChange }: WidgetConfigFormProps<TimelineConfig>) {
  const mode = config.mode ?? "preset";
  const orientation = config.orientation ?? "vertical";
  const filter: ViewPresetFilter = config.filter ?? { sortOrder: "asc" };
  const entries = config.entries ?? [];

  function updateEntry(id: string, patch: Partial<TimelineManualEntry>) {
    onChange({ ...config, entries: entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  }
  function addEntry() {
    onChange({ ...config, entries: [...entries, { id: crypto.randomUUID(), title: "" }] });
  }
  function removeEntry(id: string) {
    onChange({ ...config, entries: entries.filter((e) => e.id !== id) });
  }

  return (
    <div className="flex flex-col gap-4">
      <Field as="div">
        방향
        <div className="flex gap-1.5">
          {ORIENTATION_OPTIONS.map((opt) => (
            <ChoiceButton
              selected={orientation === opt.id}
              size="md"
              className="flex-grow"
              key={opt.id}
              onClick={() => onChange({ ...config, orientation: opt.id })}
            >
              {opt.label}
            </ChoiceButton>
          ))}
        </div>
      </Field>

      {orientation === "horizontal" && (
        <Field>
          <span className="flex items-center gap-3">
            항목 너비
            <Range
              min={90}
              max={280}
              step={10}
              value={config.itemWidth ?? HORIZONTAL_TIMELINE_ITEM_WIDTH}
              onChange={(e) => onChange({ ...config, itemWidth: Number(e.target.value) })}
              className="flex-grow"
            />
            <span className="w-12 shrink-0 text-right font-mono text-xs">
              {config.itemWidth ?? HORIZONTAL_TIMELINE_ITEM_WIDTH}px
            </span>
          </span>
          <span className="text-xs text-[var(--tool-ink-subtle)]">
            넓히면 한 칸에 글자가 더 많이 들어가요. 항목이 위젯보다 길어지면 가로로 스크롤돼요.
          </span>
        </Field>
      )}

      <Field as="div">
        항목 채우기
        <div className="flex gap-1.5">
          {MODE_OPTIONS.map((opt) => (
            <ChoiceButton
              selected={mode === opt.id}
              size="md"
              className="flex-grow"
              key={opt.id}
              onClick={() => onChange({ ...config, mode: opt.id })}
            >
              {opt.label}
            </ChoiceButton>
          ))}
        </div>
      </Field>

      {mode === "preset" ? (
        <ViewFilterFields
          filter={filter}
          pairs={data.pairs}
          posts={data.posts}
          onChange={(patch) => onChange({ ...config, filter: { ...filter, ...patch } })}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {entries.map((entry) => (
            <div key={entry.id} className="flex flex-col gap-1.5 rounded-lg border border-[var(--tool-hairline)] p-2.5">
              <TextInput
                value={entry.title}
                onChange={(e) => updateEntry(entry.id, { title: e.target.value })}
                placeholder="제목"
              />
              <TextInput
                value={entry.date ?? ""}
                onChange={(e) => updateEntry(entry.id, { date: e.target.value })}
                placeholder="날짜(선택, 자유 형식)"
              />
              <div className="flex items-center justify-between">
                <EntryImageField
                  entry={entry}
                  onChange={(patch) => updateEntry(entry.id, patch)}
                  size={36}
                  uploadLabel="이미지"
                />
                <button
                  type="button"
                  onClick={() => removeEntry(entry.id)}
                  className="text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
                >
                  항목 삭제
                </button>
              </div>
            </div>
          ))}
          <Button onClick={addEntry} size="md">
            + 항목 추가
          </Button>
        </div>
      )}

      <WidgetChromeFields
        value={config}
        onChange={(patch) => onChange({ ...config, ...patch })}
        fields={["background"]}
      />
    </div>
  );
}
