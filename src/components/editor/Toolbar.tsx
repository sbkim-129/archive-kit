"use client";

import { useEffect } from "react";
import { Button } from "@/components/tool";

interface ToolbarProps {
  title: string;
  dirtyCount: number;
  canUndo: boolean;
  canRedo: boolean;
  saving: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  exitHref: string;
}

export function Toolbar({
  title,
  dirtyCount,
  canUndo,
  canRedo,
  saving,
  onUndo,
  onRedo,
  onSave,
  exitHref,
}: ToolbarProps) {
  // 되돌리기 Ctrl/⌘+Z, 다시 실행 Ctrl/⌘+Shift+Z 또는 Ctrl+Y.
  // 입력칸에서 글자를 고치는 중이면 그 칸의 글자 되돌리기가 되도록 가로채지 않는다.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)
      )
        return;
      const key = e.key.toLowerCase();
      const redo = (key === "z" && e.shiftKey) || (key === "y" && !e.shiftKey);
      const undo = key === "z" && !e.shiftKey;
      if (undo && canUndo) {
        e.preventDefault();
        onUndo();
      } else if (redo && canRedo) {
        e.preventDefault();
        onRedo();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canUndo, canRedo, onUndo, onRedo]);

  return (
    <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--tool-hairline)] bg-[var(--tool-canvas)] px-4">
      <div className="flex items-center gap-4">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">편집 중</span>
        <span className="text-sm">{title}</span>
        <span className="rounded-full bg-[var(--tool-surface-2)] px-2 py-0.5 text-xs text-[var(--tool-ink-muted)]">
          {dirtyCount === 0 ? "저장됨" : `저장 안 됨 · ${dirtyCount}`}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          aria-label="되돌리기"
          title="되돌리기 (Ctrl/⌘+Z)"
          onClick={onUndo}
          disabled={!canUndo}
          size="lg"
          className="w-11 px-0 font-mono"
        >
          ↶
        </Button>
        <Button
          aria-label="다시 실행"
          title="다시 실행 (Ctrl/⌘+Shift+Z)"
          onClick={onRedo}
          disabled={!canRedo}
          size="lg"
          className="w-11 px-0 font-mono"
        >
          ↷
        </Button>
        <a
          href={exitHref}
          className="flex h-10 items-center rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] px-3.5 text-sm font-medium text-[var(--tool-ink)]"
        >
          나가기
        </a>
        <Button
          onClick={onSave}
          disabled={saving || dirtyCount === 0}
          variant="primary"
          size="lg"
        >
          {saving ? "저장 중..." : "저장"}
        </Button>
      </div>
    </div>
  );
}
