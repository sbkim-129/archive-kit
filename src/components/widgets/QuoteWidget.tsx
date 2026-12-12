import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetLabel, widgetCardClassName, widgetCardStyle, type TextAlignConfig, type WidgetChromeConfig } from "./shared";
import { CoverImg, type WidgetImageConfig } from "./image-display";

export interface QuoteConfig extends TextAlignConfig, WidgetImageConfig, WidgetChromeConfig {
  text: string;
}

export function QuoteRender({ config }: WidgetRenderProps<QuoteConfig>) {
  return (
    <div
      className={widgetCardClassName("flex h-full w-full flex-col gap-2 overflow-hidden border px-4 py-3", config)}
      style={widgetCardStyle(config)}
    >
      <CoverImg path={config.imagePath ?? null} config={config} className="h-14 w-full shrink-0 rounded-sm" />
      <WidgetLabel config={config}>오늘의 한마디</WidgetLabel>
      <p
        className="m-0 overflow-hidden whitespace-pre-wrap text-sm leading-relaxed"
        style={{ color: "var(--pa-ink)", fontFamily: "var(--font-hand)", textAlign: config.align ?? "left" }}
      >
        {config.text || "…"}
      </p>
    </div>
  );
}
