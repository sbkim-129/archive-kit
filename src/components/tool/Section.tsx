import type { ReactNode } from "react";
import { cx } from "./cx";

/** 도구 UI의 묶음·제목·구분선. 레이아웃 부품이라 DaisyUI 없이 테마 변수만 쓴다. */

/** 작은 묶음 제목(예: "배경", "글꼴"). */
export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]", className)}>
      {children}
    </span>
  );
}

/** 제목 + 내용을 세로로 묶는다. gap은 내용 사이 간격(기본 12px). */
export function Section({
  title,
  description,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("flex flex-col gap-3", className)}>
      {description ? (
        <div className="flex flex-col gap-1">
          <SectionTitle>{title}</SectionTitle>
          <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary)]">{description}</p>
        </div>
      ) : (
        <SectionTitle>{title}</SectionTitle>
      )}
      {children}
    </div>
  );
}

/** 테두리 있는 상자(설정 묶음). */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cx(
        "flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** 가로 구분선. */
export function Divider({ className }: { className?: string }) {
  return <div className={cx("h-px bg-[var(--tool-hairline)]", className)} />;
}
