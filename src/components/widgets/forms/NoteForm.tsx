import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { WidgetChromeFields, FontSizeField } from "./fields";
import { WidgetImageField } from "./ImageFields";
import { NOTE_DEFAULT_TITLE_SIZE } from "../NoteWidget";
import type { NoteItem, NoteConfig } from "../NoteWidget";
import { Button, Checkbox, Field, TextInput } from "@/components/tool";

export function NoteConfigForm({ config, onChange }: WidgetConfigFormProps<NoteConfig>) {
  function updateItem(id: string, patch: Partial<NoteItem>) {
    onChange({ ...config, items: config.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) });
  }
  function addItem() {
    onChange({ ...config, items: [...config.items, { id: crypto.randomUUID(), text: "", checked: false }] });
  }
  function removeItem(id: string) {
    onChange({ ...config, items: config.items.filter((it) => it.id !== id) });
  }

  return (
    <div className="flex flex-col gap-3">
      <Field>
        제목
        <TextInput value={config.title} onChange={(e) => onChange({ ...config, title: e.target.value })} />
      </Field>
      <FontSizeField
        label="제목 글자 크기"
        value={config.titleFontSize}
        defaultSize={NOTE_DEFAULT_TITLE_SIZE}
        onChange={(titleFontSize) => onChange({ ...config, titleFontSize })}
      />
      <div className="flex flex-col gap-2">
        {config.items.map((item) => (
          <div key={item.id} className="flex items-center gap-2">
            <Checkbox checked={item.checked} onChange={(e) => updateItem(item.id, { checked: e.target.checked })} />
            <TextInput
              value={item.text}
              onChange={(e) => updateItem(item.id, { text: e.target.value })}
              className="flex-grow"
            />
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              className="text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
            >
              삭제
            </button>
          </div>
        ))}
        <Button onClick={addItem} size="md">
          + 항목 추가
        </Button>
      </div>
      <WidgetImageField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
