import type { WidgetRenderProps } from "@/lib/widgets/types";
import { EditableText } from "./EditableText";
import { type TextAlignConfig } from "./shared";

export interface HomeIntroConfig extends TextAlignConfig {
  title: string;
  subtitle: string;
  /** 비우면 36px. */
  titleFontSize?: number;
  /** 비우면 14px. */
  subtitleFontSize?: number;
}

export const HOME_INTRO_DEFAULT_TITLE_SIZE = 36;
export const HOME_INTRO_DEFAULT_SUBTITLE_SIZE = 14;

export function HomeIntroRender({ config, onConfigChange }: WidgetRenderProps<HomeIntroConfig>) {
  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden" style={{ textAlign: config.align ?? "left" }}>
      <h1
        className="m-0 font-normal"
        style={{ fontFamily: "var(--font-heading)", fontSize: config.titleFontSize ?? HOME_INTRO_DEFAULT_TITLE_SIZE }}
      >
        <EditableText
          value={config.title}
          placeholder="페어 아카이브"
          onCommit={onConfigChange ? (title) => onConfigChange({ title }) : undefined}
        />
      </h1>
      {(config.subtitle || onConfigChange) && (
        <p
          className="m-0"
          style={{ color: "var(--pa-ink-muted)", fontSize: config.subtitleFontSize ?? HOME_INTRO_DEFAULT_SUBTITLE_SIZE }}
        >
          <EditableText
            value={config.subtitle}
            placeholder="소개(더블클릭해서 적어보세요)"
            onCommit={onConfigChange ? (subtitle) => onConfigChange({ subtitle }) : undefined}
          />
        </p>
      )}
    </div>
  );
}
