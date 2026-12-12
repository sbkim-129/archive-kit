import type { ReactNode } from "react";
import { cx } from "./cx";

/**
 * 도구 UI 화면의 바깥 틀. 도구 테마(data-theme="tool")와 바탕·글자색을 붙인다.
 * 편집 화면 안의 미리보기(읽는 면)도 이 안에 들어가지만, 읽는 면은 DaisyUI class를 쓰지 않아서 영향이 없다.
 */
export function ToolRoot({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div data-theme="tool" className={cx("bg-[var(--tool-canvas)] text-[var(--tool-ink)]", className)}>
      {children}
    </div>
  );
}
