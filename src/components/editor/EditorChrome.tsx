"use client";

import type { PreviewMode } from "./use-editor-session";
import { PillTabs } from "@/components/tool";

/** 홈·페어·글 편집 화면이 함께 쓰는 작은 틀 조각들(리팩토링 R2). */

/** 편집 화면 맨 위 안내문. */
export function EditorHint() {
  return (
    <div className="rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] px-5 py-4 text-sm leading-relaxed text-[var(--tool-ink-muted)]">
      편집 중 되돌리기는 브라우저 안에서만 돌아가고, 저장 버튼을 누를 때 한 번에
      저장해요. 저장하면 방문자 페이지에도 바로 반영돼요.
    </div>
  );
}

/** 저장 실패 등 오류 안내. 없으면 아무것도 안 그린다. */
export function EditorError({ message }: { message: string | null }) {
  if (!message) return null;
  return <div className="rounded-lg border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-300">{message}</div>;
}

export const PREVIEW_MODES = [
  { id: "desktop", label: "데스크톱" },
  { id: "mobile", label: "모바일" },
] as const satisfies readonly { id: PreviewMode; label: string }[];

/** 미리보기 데스크톱·모바일 전환 버튼. */
export function PreviewModeToggle({ mode, onChange }: { mode: PreviewMode; onChange: (mode: PreviewMode) => void }) {
  return <PillTabs options={PREVIEW_MODES} value={mode} onChange={onChange} />;
}

/** 맨 아래 "꾸미기 전 기본 상태로 되돌리기" 줄. */
export function ResetToDefaultBar({ onReset }: { onReset: () => void }) {
  return (
    <div className="border-t border-[var(--tool-hairline)] bg-[var(--tool-canvas)] px-6 py-2 text-right">
      <button type="button" onClick={onReset} className="text-xs text-[var(--tool-ink-subtle)] hover:text-red-400">
        꾸미기 전 기본 상태로 되돌리기
      </button>
    </div>
  );
}
