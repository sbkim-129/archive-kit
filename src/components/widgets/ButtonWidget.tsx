import type { CSSProperties } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { Linkable, type LinkConfig } from "./shared";
import { EditableText } from "./EditableText";
import { CopyButton } from "./CopyButton";

export interface ButtonConfig extends LinkConfig {
  text: string;
  /** 채운 버튼 또는 외곽선 버튼. 비우면 채운 버튼. */
  style?: "filled" | "outline";
  /** 비우면 14px. */
  fontSize?: number;
  /** 누르면 할 일. 비우면 링크로 이동("link"). "copy"면 copyText를 복사한다. */
  action?: "link" | "copy";
  /** "텍스트 복사" 모드에서 복사될 글자. */
  copyText?: string;
  /** 복사한 뒤 잠깐 버튼에 보여줄 문구. 비우면 "복사했어요!". */
  copiedLabel?: string;
}

export const BUTTON_DEFAULT_FONT_SIZE = 14;
export const DEFAULT_COPIED_LABEL = "복사했어요!";

/**
 * 누르면 정한 링크로 이동하거나(기본), 정해 둔 글자를 복사하는 버튼. 안쪽 글자는 더블클릭해서 바로 고칠 수 있다.
 * 편집 화면(onConfigChange가 있을 때)에서는 이동·복사가 꺼진다.
 */
export function ButtonRender({ config, onConfigChange }: WidgetRenderProps<ButtonConfig>) {
  const isOutline = config.style === "outline";
  const editing = Boolean(onConfigChange);
  const faceClassName = "flex h-full w-full items-center justify-center px-4 text-center";
  const faceStyle: CSSProperties = {
    borderRadius: "var(--pa-radius)",
    backgroundColor: isOutline ? "transparent" : "var(--pa-accent-filled)",
    color: isOutline ? "var(--pa-accent)" : "var(--pa-button-ink, #fff)",
    borderWidth: isOutline ? "var(--pa-border-width, 1px)" : 0,
    borderStyle: isOutline ? "solid" : undefined,
    borderColor: isOutline ? "var(--pa-accent)" : undefined,
    fontSize: config.fontSize ?? BUTTON_DEFAULT_FONT_SIZE,
  };
  const label = (
    <EditableText
      value={config.text}
      placeholder="버튼"
      onCommit={onConfigChange ? (text) => onConfigChange({ text }) : undefined}
    />
  );

  if (config.action === "copy") {
    return (
      <CopyButton
        text={config.copyText ?? ""}
        copiedLabel={config.copiedLabel || DEFAULT_COPIED_LABEL}
        disabled={editing}
        className="block h-full w-full"
        faceClassName={faceClassName}
        faceStyle={faceStyle}
      >
        {label}
      </CopyButton>
    );
  }
  return (
    <Linkable config={config} disabled={editing} className="block h-full w-full">
      <div className={faceClassName} style={faceStyle}>
        {label}
      </div>
    </Linkable>
  );
}
