import type { ButtonHTMLAttributes } from "react";
import { cx, withDefaults } from "./cx";

/**
 * 도구 UI 버튼 — DaisyUI `btn`에 도구 테마(globals.css의 "tool")를 입힌 것.
 *   default: surface-2 바탕 + hairline 테두리. 마우스를 올리면 보라 테두리
 *   primary: 보라 바탕(저장 같은 주요 동작)
 *   ghost:   테두리·바탕 없는 글자 버튼
 *   danger:  ghost인데 마우스를 올리면 빨간 글자(삭제)
 */
export type ButtonVariant = "default" | "primary" | "ghost" | "danger";
/** sm: 높이 32px·작은 글자(대부분), md: 36px(설정 폼), lg: 40px(저장 버튼). */
export type ButtonSize = "xs" | "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  default: "",
  primary: "btn-primary",
  ghost: "btn-ghost",
  danger: "btn-ghost hover:text-red-400",
};

/** xs·sm은 DaisyUI 크기 class, md·lg는 DaisyUI에 없는 높이라 직접 준다(className에 같은 종류를 주면 그쪽을 쓴다). */
const SIZE: Record<ButtonSize, string[]> = {
  xs: ["btn-xs"],
  sm: ["btn-sm"],
  md: ["h-9", "px-3", "text-sm"],
  lg: ["h-10", "px-3.5", "text-sm"],
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 알약 모양(둥근 끝). 탭처럼 고르는 줄에만 쓴다(DESIGN.md). */
  pill?: boolean;
}

/** 글자 굵기: 주요 버튼은 중간, 나머지는 보통(DaisyUI 기본은 굵게). className에 font-…를 주면 그것을 쓴다. */
function weight(variant: ButtonVariant, className: string | undefined) {
  if (/(^|\s)font-(thin|light|normal|medium|semibold|bold)/.test(className ?? "")) return "";
  return variant === "primary" ? "font-medium" : "font-normal";
}

export function Button({ variant = "default", size = "sm", pill, className, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx("btn", VARIANT[variant], withDefaults(className, SIZE[size]), weight(variant, className), pill && "rounded-full", className)}
      {...rest}
    />
  );
}
