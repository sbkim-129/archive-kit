import type { CSSProperties } from "react";
import type { AuroraColors, ThemeOverrides } from "./types";
import { fontFamilyOf } from "@/config/fonts";

/** 텍스처 id -> 실제 CSS 배경 패턴. 색은 --pa-texture-tint(잉크·배경 혼합)를 참조해서 어떤 팔레트에도 자연스럽게 맞는다. */
const TEXTURE_PATTERNS: Record<string, string> = {
  dots: "radial-gradient(var(--pa-texture-tint) 1px, transparent 1px)",
  lines: "repeating-linear-gradient(180deg, var(--pa-texture-tint) 0, var(--pa-texture-tint) 1px, transparent 1px, transparent 26px)",
  grid: "linear-gradient(var(--pa-texture-tint) 1px, transparent 1px), linear-gradient(90deg, var(--pa-texture-tint) 1px, transparent 1px)",
};

/** 오로라 색 얼룩 4개의 기본값·자리·불투명도 — 안 고른 자리는 이 기본 팔레트를 쓴다. */
const AURORA_BLOBS: { key: "a" | "b" | "c" | "d"; default: string; opacity: number; at: string; spread: string }[] = [
  { key: "a", default: "#ffffff", opacity: 0.9, at: "12% 18%", spread: "38%" },
  { key: "b", default: "#8cb4ff", opacity: 0.55, at: "85% 8%", spread: "48%" },
  { key: "c", default: "#ff9ede", opacity: 0.42, at: "78% 88%", spread: "50%" },
  { key: "d", default: "#a0ffd6", opacity: 0.4, at: "10% 82%", spread: "50%" },
];

function auroraGradient(colors: AuroraColors | undefined): string {
  return AURORA_BLOBS.map((blob) => {
    const color = colors?.[blob.key] || blob.default;
    const mixed = `color-mix(in srgb, ${color} ${Math.round(blob.opacity * 100)}%, transparent)`;
    return `radial-gradient(at ${blob.at}, ${mixed} 0, transparent ${blob.spread})`;
  }).join(", ");
}

/** "#rgb"/"#rrggbb" 색이 어두운지(밝기 0.45 미만). 알 수 없는 형식이면 밝은 색으로 본다. */
export function isDarkColor(color: string | undefined): boolean {
  const hex = color?.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return false;
  const full = hex.length === 3 ? hex.split("").map((ch) => ch + ch).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

/**
 * 저장된 테마를 실제 CSS 변수로 바꾼다. 값이 없는 항목은 아예 안 넣어서
 * globals.css의 꾸미기 전 기본 상태(:root 기본값)가 그대로 적용되게 한다.
 */
export function themeCssVars(theme: ThemeOverrides): CSSProperties {
  const vars: Record<string, string> = {};
  const c = theme.colors ?? {};
  const f = theme.fonts ?? {};

  if (c.background) vars["--pa-bg"] = c.background;
  if (c.paper) vars["--pa-paper"] = c.paper;
  if (c.line) vars["--pa-line"] = c.line;
  if (c.ink) vars["--pa-ink"] = c.ink;
  if (c.bubbleCharacter) vars["--pa-bubble-char"] = c.bubbleCharacter;
  if (c.bubbleUser) vars["--pa-bubble-user"] = c.bubbleUser;
  if (c.ink) {
    // globals.css의 --pa-ink-muted/--pa-ink-faint는 밝은 배경(미니멀) 기준 고정 회색이라
    // 픽셀아트처럼 어두운 테마에서는 카드 색과 거의 구분이 안 됐다(가독성 버그) — 테마마다
    // 자기 ink 색을 자기 paper 색 쪽으로 섞어서 항상 그 테마 안에서 대비가 나오게 한다.
    const mixTarget = c.paper ?? c.background ?? "white";
    vars["--pa-ink-muted"] = `color-mix(in srgb, ${c.ink} 72%, ${mixTarget})`;
    vars["--pa-ink-faint"] = `color-mix(in srgb, ${c.ink} 52%, ${mixTarget})`;
  }
  if (c.accent) {
    vars["--pa-accent"] = c.accent;
    // 강조색 하나만 골라도 채운 버튼·옅은 배경·호버색이 같이 따라가게 계산해서 만든다.
    vars["--pa-accent-filled"] = `color-mix(in srgb, ${c.accent} 92%, black)`;
    // 옅은 배경(콜아웃·말풍선 기본색 등): 밝은 테마는 흰색 쪽으로, 어두운 테마는 종이색 쪽으로 섞는다.
    // 예전엔 늘 흰색과 섞어서, 어두운 테마에선 거의 흰 상자에 밝은 글자가 올라가 글자가 안 보였다.
    vars["--pa-accent-soft"] = isDarkColor(c.paper)
      ? `color-mix(in srgb, ${c.accent} 26%, ${c.paper})`
      : `color-mix(in srgb, ${c.accent} 14%, white)`;
    vars["--pa-accent-hover"] = `color-mix(in srgb, ${c.accent} 80%, black)`;
  }
  // 세부 색: 안 고르면 변수를 안 넣어서, 쓰는 쪽의 기본값(종이색·포인트색·흰색)을 따른다.
  if (c.card) vars["--pa-card"] = c.card;
  if (c.button) vars["--pa-accent-filled"] = c.button;
  if (c.buttonInk) vars["--pa-button-ink"] = c.buttonInk;

  const heading = fontFamilyOf(f.heading);
  const body = fontFamilyOf(f.body);
  const hand = fontFamilyOf(f.hand);
  if (heading) vars["--font-heading"] = heading;
  if (body) vars["--font-body"] = body;
  if (hand) vars["--font-hand"] = hand;

  vars["--pa-texture-image"] = theme.texture
    ? theme.texture === "aurora"
      ? auroraGradient(theme.auroraColors)
      : (TEXTURE_PATTERNS[theme.texture] ?? "none")
    : "none";
  vars["--pa-texture-size"] = theme.texture === "lines" ? "auto" : theme.texture === "aurora" ? "cover" : "26px 26px";

  if (theme.radius !== undefined) vars["--pa-radius"] = `${theme.radius}px`;
  vars["--pa-shadow"] = theme.shadow || "none";
  vars["--pa-blur"] = theme.blur || "none";
  vars["--pa-border-width"] = `${theme.borderWidth ?? 1}px`;

  return vars as CSSProperties;
}
