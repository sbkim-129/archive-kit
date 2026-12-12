import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cx, withDefaults } from "./cx";

/**
 * 도구 UI 입력 부품 — 안쪽은 DaisyUI(`input`·`select`·`textarea`·`checkbox`·`range`)에 도구 테마를 입힌 것.
 * 이름표 + 입력칸 묶음은 Field, 켜고 끄는 칸은 CheckField, 숫자 끌기는 RangeField.
 */

export type FieldSize = "sm" | "md" | "lg";

/** 입력칸 높이: sm 32px, md 36px(설정 폼 기본), lg 40px(로그인처럼 한 칸만 있는 화면). */
const FIELD_SIZE: Record<FieldSize, string> = { sm: "h-8", md: "h-9", lg: "h-10" };

export function TextInput({
  size = "md",
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { size?: FieldSize }) {
  return <input className={cx("input", withDefaults(className, ["w-full", FIELD_SIZE[size], "text-sm", "px-2"]), className)} {...rest} />;
}

export function Select({
  size = "md",
  className,
  ...rest
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & { size?: FieldSize }) {
  return <select className={cx("select", withDefaults(className, ["w-full", FIELD_SIZE[size], "text-sm"]), className)} {...rest} />;
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx("textarea py-1.5", withDefaults(className, ["w-full", "text-sm", "px-2"]), className)} {...rest} />;
}

export function Checkbox({ className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return <input type="checkbox" className={cx("checkbox checkbox-xs checkbox-primary", className)} {...rest} />;
}

/** 슬라이더. 너비를 안 주면 브라우저 기본 슬라이더 너비(DaisyUI 기본은 20rem이라 옆 글자를 밀어낸다). */
export function Range({ className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return <input type="range" className={cx("range range-xs range-primary", withDefaults(className, ["w-auto"]), className)} {...rest} />;
}

/**
 * 이름표 + 입력 묶음. 이름표가 위(기본)·옆(inline).
 * 안에 버튼 여럿(Segmented)이 들어가면 as="div"로 — label로 감싸면 이름표를 눌렀을 때 첫 버튼이 눌린다.
 */
export function Field({
  label,
  hint,
  inline,
  as = "label",
  className,
  children,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  inline?: boolean;
  as?: "label" | "div";
  className?: string;
  children: ReactNode;
}) {
  const Tag = as;
  return (
    <Tag
      className={cx(
        "text-sm text-[var(--tool-ink-muted)]",
        inline ? "flex items-center gap-3" : "flex flex-col gap-1.5",
        className,
      )}
    >
      {inline && label ? <span className="shrink-0">{label}</span> : label}
      {children}
      {hint && <Hint>{hint}</Hint>}
    </Tag>
  );
}

/** 켜고 끄는 칸 + 이름표. */
export function CheckField({
  label,
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode }) {
  return (
    <label className={cx("flex items-center gap-2.5 text-sm text-[var(--tool-ink-muted)]", className)}>
      <Checkbox {...rest} />
      {label}
    </label>
  );
}

/** 이름표 + 슬라이더 + 지금 값. format으로 값 표시를 바꾼다(예: 12 → "12px"). */
export function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format = String,
  className,
}: {
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  className?: string;
}) {
  return (
    <label className={cx("flex items-center gap-3 text-sm text-[var(--tool-ink-muted)]", className)}>
      <span className="shrink-0">{label}</span>
      <Range
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-grow"
      />
      <span className="w-9 shrink-0 text-right font-mono text-xs">{format(value)}</span>
    </label>
  );
}

/** 입력 밑의 작은 설명 글. */
export function Hint({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-xs leading-relaxed text-[var(--tool-ink-tertiary)]", className)}>{children}</p>;
}
