"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

interface EditableTextProps {
  value: string;
  placeholder?: string;
  /** 없으면 지금까지처럼 평범한 텍스트로만 보인다 — 방문자 화면에는 이 prop을 절대 안 넘긴다. */
  onCommit?: (value: string) => void;
  className?: string;
  style?: CSSProperties;
  /** 여러 줄 입력(글상자 등). 켜면 Enter가 저장 대신 줄바꿈이 되고, 저장은 포커스 아웃으로만 한다. */
  multiline?: boolean;
}

/**
 * 편집 화면에서만 쓰는 인라인 편집 텍스트. 더블클릭하면 그 자리에서 바로 고칠 수 있다.
 * Enter(포커스 아웃)로 저장, Esc로 취소. 드래그·선택 동작과 안 부딪히게, 편집 중일 때만
 * mousedown을 가로챈다(편집 전에는 그대로 흘려보내서 캔버스 드래그가 평소대로 된다).
 */
export function EditableText({ value, placeholder, onCommit, className, style, multiline }: EditableTextProps) {
  const [isEditing, setIsEditing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const Tag = multiline ? "div" : "span";

  useEffect(() => {
    if (!isEditing || !ref.current) return;
    const node = ref.current;
    node.focus();
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [isEditing]);

  const multilineStyle: CSSProperties | undefined = multiline ? { whiteSpace: "pre-wrap" } : undefined;

  if (!onCommit) {
    return (
      <Tag className={className} style={{ ...multilineStyle, ...style }}>
        {value || placeholder}
      </Tag>
    );
  }

  function commit() {
    const node = ref.current;
    const text = (multiline ? node?.innerText : node?.textContent) ?? "";
    setIsEditing(false);
    if (text !== value) onCommit!(text);
  }

  function cancel() {
    if (ref.current) ref.current.textContent = value;
    setIsEditing(false);
  }

  return (
    <Tag
      ref={ref}
      className={className}
      style={{
        ...multilineStyle,
        ...style,
        pointerEvents: "auto",
        cursor: "text",
        outline: isEditing ? "2px solid var(--pa-accent)" : "none",
        outlineOffset: 2,
        borderRadius: 4,
      }}
      contentEditable={isEditing}
      suppressContentEditableWarning
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
      onMouseDown={(e) => {
        if (isEditing) e.stopPropagation();
      }}
      onBlur={() => {
        if (isEditing) commit();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !multiline) {
          e.preventDefault();
          (e.target as HTMLElement).blur();
        } else if (e.key === "Escape") {
          e.preventDefault();
          cancel();
        }
      }}
    >
      {value || placeholder}
    </Tag>
  );
}
