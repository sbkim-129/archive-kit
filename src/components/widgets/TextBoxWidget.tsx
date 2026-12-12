"use client";

import { useState } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { cardStyle, Linkable, type LinkConfig, type TextAlignConfig } from "./shared";
import { EditableText } from "./EditableText";
import { CoverImg, type WidgetImageConfig } from "./image-display";

export interface TextBoxConfig extends TextAlignConfig, WidgetImageConfig, LinkConfig {
  text: string;
  /** 켜면 테마 카드 배경(--pa-paper 등)을 보여준다. 끄면 텍스트만 떠 있는 스티커처럼 보인다. */
  background?: boolean;
  /** 켜면 첫 줄만 보이다가 "더보기"를 눌러야 전체가 펼쳐진다. */
  collapsible?: boolean;
  /** 비우면 14px. */
  fontSize?: number;
}

export const TEXT_BOX_DEFAULT_FONT_SIZE = 14;

export function TextBoxRender({ config, onConfigChange }: WidgetRenderProps<TextBoxConfig>) {
  const [expanded, setExpanded] = useState(false);
  const collapsed = (config.collapsible ?? false) && !expanded;
  const firstLine = (config.text || "텍스트를 입력하세요").split("\n")[0];
  // 펼쳤을 때는 원래 상자 높이(h-full)에 안 맞춰 자르지 않고, 내용 길이만큼 자연스럽게 늘어나게 한다.
  // 부모(캔버스 아이템 칸)는 overflow를 안 잘라서, 늘어난 높이가 그대로 아래로 보인다.
  const growsWhenExpanded = (config.collapsible ?? false) && expanded;

  return (
    <Linkable
      config={config}
      disabled={Boolean(onConfigChange)}
      className={`flex w-full flex-col gap-1.5 px-3 py-2 ${growsWhenExpanded ? "h-auto min-h-full" : "h-full overflow-hidden"}`}
      style={{
        ...(config.background ? { ...cardStyle, borderStyle: "solid" } : undefined),
        ...(growsWhenExpanded ? { position: "relative", zIndex: 20 } : undefined),
      }}
    >
      <CoverImg path={config.imagePath ?? null} config={config} className="h-14 w-full shrink-0 rounded-sm" />
      <div
        className="w-full leading-relaxed"
        style={{
          color: "var(--pa-ink)",
          textAlign: config.align ?? "left",
          fontSize: config.fontSize ?? TEXT_BOX_DEFAULT_FONT_SIZE,
        }}
      >
        {collapsed ? (
          <span className="truncate">{firstLine}</span>
        ) : (
          <EditableText
            value={config.text}
            placeholder="텍스트를 입력하세요"
            multiline
            onCommit={onConfigChange ? (text) => onConfigChange({ text }) : undefined}
          />
        )}
      </div>
      {config.collapsible && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="self-start text-xs no-underline"
          style={{ color: "var(--pa-accent)" }}
        >
          {expanded ? "접기" : "더보기"}
        </button>
      )}
    </Linkable>
  );
}
