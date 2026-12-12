import type { ReactNode } from "react";
import { Button, type ButtonProps, type ButtonSize } from "./Button";
import { cx } from "./cx";

/**
 * 고르는 버튼 — DaisyUI `btn-outline` + aria-pressed. 안 고른 것은 흐린 글자, 고른 것은 보라 테두리.
 * 한 개짜리(켜고 끄기, 목록의 칩)는 ChoiceButton, 여러 개 중 하나 고르기는 Segmented.
 */
export function ChoiceButton({ selected, className, ...rest }: Omit<ButtonProps, "variant"> & { selected: boolean }) {
  return <Button aria-pressed={selected} className={cx("btn-outline", className)} {...rest} />;
}

export interface ChoiceOption<T extends string> {
  id: T;
  label: ReactNode;
  /** 마우스를 올리면 보이는 설명. */
  title?: string;
  disabled?: boolean;
}

/**
 * 여러 개 중 하나 고르기(정렬·모양·배치 등).
 * fill이면 버튼들이 줄을 같은 너비로 나눠 채우고, 아니면 내용 크기대로 놓고 넘치면 줄을 바꾼다.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  fill = true,
  pill,
  className,
  buttonClassName,
}: {
  options: readonly ChoiceOption<T>[];
  value: T | undefined;
  onChange: (id: T) => void;
  size?: ButtonSize;
  fill?: boolean;
  pill?: boolean;
  className?: string;
  buttonClassName?: string;
}) {
  return (
    <div className={cx("flex gap-1.5", !fill && "flex-wrap", className)}>
      {options.map((opt) => (
        <ChoiceButton
          key={opt.id}
          selected={value === opt.id}
          onClick={() => onChange(opt.id)}
          title={opt.title}
          disabled={opt.disabled}
          size={size}
          pill={pill}
          className={cx(fill && "flex-1", buttonClassName)}
        >
          {opt.label}
        </ChoiceButton>
      ))}
    </div>
  );
}

/**
 * 알약 탭 — 화면 안 보기 전환(스티커·위젯 / 테마, 데스크톱 / 모바일 등). DaisyUI `btn-ghost`에 aria-selected.
 * 고른 탭은 surface-2 바탕, 나머지는 흐린 글자. fill이면 탭들이 줄을 같은 너비로 나눠 채운다.
 */
export function PillTabs<T extends string>({
  options,
  value,
  onChange,
  fill,
  className,
}: {
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (id: T) => void;
  fill?: boolean;
  className?: string;
}) {
  return (
    <div role="tablist" className={cx("flex gap-1", className)}>
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          role="tab"
          aria-selected={value === opt.id}
          title={opt.title}
          disabled={opt.disabled}
          onClick={() => onChange(opt.id)}
          className={cx("btn btn-ghost h-9 rounded-full px-3.5 text-sm font-medium", fill && "flex-1")}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
