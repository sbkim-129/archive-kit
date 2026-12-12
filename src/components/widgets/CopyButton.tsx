"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/** 클립보드에 글자를 넣는다. 오래된 브라우저(주로 옛 iOS)에선 숨긴 글상자를 선택해 복사하는 방식으로 대신한다. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

/**
 * 누르면 정해 둔 글자를 복사하는 버튼(버튼 위젯의 "텍스트 복사" 모드). 겉모양 상자(faceClassName·faceStyle)
 * 안에 children(버튼 글자)을 그리고, 복사되면 잠깐 동안 글자만 copiedLabel로 바꾼다 — 버튼 색·모양은 그대로.
 * 편집 화면에서는 disabled라 평범한 상자로만 그려진다(글자 편집·드래그용).
 */
export function CopyButton({
  text,
  copiedLabel,
  disabled,
  className,
  faceClassName,
  faceStyle,
  children,
}: {
  text: string;
  copiedLabel: string;
  disabled?: boolean;
  className?: string;
  faceClassName?: string;
  faceStyle?: CSSProperties;
  children: ReactNode;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 1600);
    return () => clearTimeout(timer);
  }, [state]);

  const face = (label: ReactNode) => (
    <div className={faceClassName} style={faceStyle}>
      {label}
    </div>
  );

  if (disabled) {
    return <div className={className}>{face(children)}</div>;
  }

  return (
    <button
      type="button"
      aria-label="텍스트 복사"
      className={className}
      style={{ cursor: "pointer", font: "inherit", padding: 0, border: 0, background: "none" }}
      onClick={async () => setState((await copyText(text)) ? "copied" : "failed")}
    >
      {face(state === "idle" ? children : state === "copied" ? copiedLabel : "복사하지 못했어요")}
    </button>
  );
}
