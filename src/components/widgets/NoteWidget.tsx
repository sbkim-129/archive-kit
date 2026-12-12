import type { WidgetRenderProps } from "@/lib/widgets/types";
import { widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { EditableText } from "./EditableText";
import { CoverImg, type WidgetImageConfig } from "./image-display";

export interface NoteItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface NoteConfig extends WidgetImageConfig, WidgetChromeConfig {
  title: string;
  items: NoteItem[];
  /** 제목 글자 크기(px). 비우면 11px. */
  titleFontSize?: number;
}

export const NOTE_DEFAULT_TITLE_SIZE = 11;

export function NoteRender({ config, onConfigChange }: WidgetRenderProps<NoteConfig>) {
  return (
    <div
      className={widgetCardClassName("flex h-full w-full flex-col gap-2 overflow-hidden border px-4 py-3", config)}
      style={widgetCardStyle(config)}
    >
      <CoverImg path={config.imagePath ?? null} config={config} className="h-14 w-full shrink-0 rounded-sm" />
      {!config.hideLabel && (
        <span
          className="tracking-wide"
          style={{ color: "var(--pa-ink-faint)", fontSize: config.titleFontSize ?? NOTE_DEFAULT_TITLE_SIZE }}
        >
          <EditableText
            value={config.title}
            placeholder="메모"
            onCommit={onConfigChange ? (title) => onConfigChange({ title }) : undefined}
          />
        </span>
      )}
      <div className="flex flex-col gap-1.5 overflow-hidden">
        {config.items.length === 0 && (
          <span className="text-xs" style={{ color: "var(--pa-ink-faint)" }}>
            항목이 없어요.
          </span>
        )}
        {config.items.map((item) => (
          <label
            key={item.id}
            className="flex items-center gap-2 text-xs"
            style={{ color: item.checked ? "var(--pa-ink-faint)" : "var(--pa-ink)" }}
          >
            <input type="checkbox" checked={item.checked} readOnly className="h-3.5 w-3.5" />
            <span style={item.checked ? { textDecoration: "line-through" } : undefined}>{item.text}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
