"use client";

import type { LayoutScope, ThemeOverrides } from "@/lib/layout/types";
import { THEME_FONTS } from "@/config/fonts";
import { BASE_THEME_DEFAULTS } from "@/lib/layout/defaults";
import { mergeThemes } from "@/lib/layout/merge-theme";
import { ColorField } from "./ColorField";
import { Select } from "@/components/tool";

interface ThemeTabProps {
  theme: ThemeOverrides;
  onChange: (theme: ThemeOverrides) => void;
  themeEditorHref: string;
  /** 없으면 너비 설정을 안 보여준다 — 글 상세에서만 의미가 있다. */
  scope?: LayoutScope;
  /** 글 편집에서만: 이 글이 속한 페어의 테마 원본. 비운 항목이 이걸 따른다. */
  parentTheme?: ThemeOverrides;
}

export function ThemeTab({ theme, onChange, themeEditorHref, scope, parentTheme }: ThemeTabProps) {
  const colors = theme.colors ?? {};
  const fonts = theme.fonts ?? {};
  // 안 건드린 항목은 이 단계가 실제로 따르는 값(고른 프리셋, 글은 페어 테마)을 보여준다.
  const effective = mergeThemes(theme, parentTheme);
  const effectiveColors = effective.colors ?? {};
  const effectiveFonts = effective.fonts ?? {};

  function setColor(key: keyof NonNullable<ThemeOverrides["colors"]>, value: string | undefined) {
    onChange({ ...theme, colors: { ...colors, [key]: value } });
  }

  function setFont(key: keyof NonNullable<ThemeOverrides["fonts"]>, value: string) {
    onChange({ ...theme, fonts: { ...fonts, [key]: value || undefined } });
  }

  return (
    <div className="flex flex-col gap-6 p-4">
      <div className="rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3 text-xs leading-relaxed text-[var(--tool-ink-muted)]">
        비운 항목은{" "}
        <strong className="text-[var(--tool-ink)]">{parentTheme ? "이 글이 속한 페어의 테마" : "고른 프리셋 기본값"}</strong>을
        따라가요.
      </div>

      <a
        href={themeEditorHref}
        className="flex h-10 items-center justify-between rounded-lg bg-[var(--tool-primary)] px-3.5 text-sm font-medium text-white"
      >
        테마 자세히 편집
      </a>

      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">배경</span>
        <ColorField
          label="바탕"
          value={colors.background}
          placeholder={effectiveColors.background ?? BASE_THEME_DEFAULTS.background}
          onChange={(v) => setColor("background", v)}
        />
      </div>

      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">글꼴</span>
        <Select
          aria-label="제목 글꼴"
          value={fonts.heading ?? ""}
          onChange={(e) => setFont("heading", e.target.value)}
        >
          <option value="">
            제목 — {THEME_FONTS.find((f) => f.id === effectiveFonts.heading)?.label ?? "기본값"} 따름
          </option>
          {THEME_FONTS.map((f) => (
            <option key={f.id} value={f.id}>
              제목 — {f.label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="본문 글꼴"
          value={fonts.body ?? ""}
          onChange={(e) => setFont("body", e.target.value)}
        >
          <option value="">
            본문 — {THEME_FONTS.find((f) => f.id === effectiveFonts.body)?.label ?? "기본값"} 따름
          </option>
          {THEME_FONTS.map((f) => (
            <option key={f.id} value={f.id}>
              본문 — {f.label}
            </option>
          ))}
        </Select>
      </div>

      {scope === "post" && (
        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">너비</span>
          <div className="flex gap-1.5">
            {(
              [
                { id: "standard" as const, label: "표준" },
                { id: "wide" as const, label: "넓게" },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...theme, contentWidth: opt.id })}
                className={`h-9 flex-grow rounded-lg border text-sm ${
                  (theme.contentWidth ?? "standard") === opt.id
                    ? "border-[var(--tool-primary)] bg-[var(--tool-surface-2)] text-[var(--tool-ink)]"
                    : "border-[var(--tool-hairline)] bg-[var(--tool-canvas)] text-[var(--tool-ink-subtle)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">말풍선</span>
        <ColorField
          label="캐릭터"
          value={colors.bubbleCharacter}
          placeholder={effectiveColors.bubbleCharacter ?? BASE_THEME_DEFAULTS.bubbleCharacter}
          onChange={(v) => setColor("bubbleCharacter", v)}
        />
        <ColorField
          label="유저"
          value={colors.bubbleUser}
          placeholder={effectiveColors.bubbleUser ?? BASE_THEME_DEFAULTS.bubbleUser}
          onChange={(v) => setColor("bubbleUser", v)}
        />
      </div>
    </div>
  );
}
