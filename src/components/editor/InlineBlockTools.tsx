"use client";

import { useEffect, useRef, useState } from "react";
import type { BlockSetting } from "@/lib/layout/types";
import {
  BlockSettingControls,
  blockSettingSummary,
  type EditableBlockKind,
  type SpeakerNames,
} from "./BlockSettingControls";
import { Button } from "@/components/tool";

/**
 * 글 편집 미리보기에서 설정할 수 있는 블록 위에 마우스를 올리면 모서리에 뜨는 작은 버튼 + 드롭다운.
 * 오른쪽 패널까지 가지 않고 블록 바로 옆에서 스타일을 바꾼다. 블록 감싸개(group/block, relative) 안에 둔다.
 * 여닫기는 직접 한다(DaisyUI dropdown은 버튼에 포커스가 남아 있으면 열린 채라, 다시 눌러 닫기·Esc로 닫기가 안 된다).
 */
export function InlineBlockTools({
  kind,
  setting,
  onChange,
  speakerNames,
  side = "right",
}: {
  kind: EditableBlockKind;
  setting: BlockSetting | undefined;
  onChange: (next: BlockSetting) => void;
  speakerNames?: SpeakerNames;
  /** 버튼을 둘 모서리. 오른쪽으로 붙는 말풍선처럼 오른쪽 위가 가려지는 블록은 왼쪽에 둔다. */
  side?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // 바깥을 누르거나 Esc를 누르면 닫는다.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const sideClass = side === "left" ? "left-1" : "right-1";

  return (
    <div
      ref={rootRef}
      data-block-tools
      // 도구 UI라서 테마 글꼴 대신 도구 글꼴을 쓴다.
      style={{ fontFamily: "var(--font-ui)" }}
      // 열린 드롭다운이 아래 블록의 버튼보다 위에 오도록 z를 한 칸 더 올린다.
      className={`absolute top-1 ${sideClass} ${
        open ? "z-[1001] opacity-100" : "z-[1000] opacity-0 group-hover/block:opacity-100 focus-within:opacity-100"
      } transition-opacity`}
    >
      <Button
        pill
        size="xs"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="h-7 gap-1 bg-[var(--tool-surface-1)] px-2.5 text-xs shadow-lg"
      >
        <span aria-hidden>✎</span>
        {blockSettingSummary(kind, setting)}
        <span aria-hidden className="text-[10px] text-[var(--tool-ink-subtle)]">
          ▾
        </span>
      </Button>
      {open && (
        <div
          className={`absolute top-full mt-1.5 ${
            side === "left" ? "left-0" : "right-0"
          } w-72 rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-3 text-left text-[var(--tool-ink)] shadow-2xl`}
        >
          <BlockSettingControls kind={kind} setting={setting} onChange={onChange} speakerNames={speakerNames} />
        </div>
      )}
    </div>
  );
}
