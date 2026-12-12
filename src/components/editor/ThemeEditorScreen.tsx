"use client";

import { useRef, useState } from "react";
import type {
  LayoutDocument,
  LayoutScope,
  ParticleDirection,
  ParticleKind,
  ParticleSetting,
  ThemeOverrides,
} from "@/lib/layout/types";
import { STYLE_PRESETS } from "@/config/presets";
import { THEME_FONTS } from "@/config/fonts";
import { BASE_THEME_DEFAULTS } from "@/lib/layout/defaults";
import { mergeThemes } from "@/lib/layout/merge-theme";
import type { ThemeSource } from "@/lib/layout/theme-sources";
import { useHistory } from "./useHistory";
import { ColorField } from "./ColorField";
import { BackgroundField } from "./BackgroundField";
import { ThemePreview } from "./ThemePreview";
import { CustomCssField } from "./CustomCssField";
import { PageDecorField } from "./PageDecorField";
import { RealPagePreview } from "./RealPagePreview";
import { themeCssVars } from "@/lib/layout/theme-vars";
import { ParticleEffects } from "@/components/effects/ParticleEffects";
import { Button, Checkbox, ChoiceButton, Field, PillTabs, Range, Select, TextArea, TextInput, ToolRoot } from "@/components/tool";
import { PREVIEW_MODES } from "./EditorChrome";
import { fileUrl } from "@/config/paths";

function blurPx(blur: string | null | undefined): number {
  const m = blur ? /blur\((\d+)px\)/.exec(blur) : null;
  return m ? Number(m[1]) : 0;
}

const TEXTURE_OPTIONS = [
  { id: "none", label: "없음" },
  { id: "dots", label: "점" },
  { id: "lines", label: "줄" },
  { id: "grid", label: "격자" },
  { id: "aurora", label: "오로라" },
];

const PARTICLE_KIND_OPTIONS: { id: ParticleKind; label: string }[] = [
  { id: "snow", label: "눈송이" },
  { id: "sparkle", label: "반짝이" },
  { id: "star", label: "별" },
  { id: "crossDot", label: "십자 도트" },
];

const PARTICLE_DIRECTION_OPTIONS: { id: ParticleDirection; label: string }[] = [
  { id: "down", label: "아래로" },
  { id: "up", label: "위로" },
  { id: "left", label: "왼쪽으로" },
  { id: "right", label: "오른쪽으로" },
];

function ParticleGroup({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ParticleSetting;
  onChange: (patch: Partial<ParticleSetting>) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-4">
      <label className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <Checkbox checked={value.enabled} onChange={(e) => onChange({ enabled: e.target.checked })} />
      </label>
      {value.enabled && (
        <>
          <div className="grid grid-cols-4 gap-2">
            {PARTICLE_KIND_OPTIONS.map((opt) => (
              <ChoiceButton
                selected={value.kind === opt.id}
                size="md"
                className="text-xs"
                key={opt.id}
                onClick={() => onChange({ kind: opt.id })}
              >
                {opt.label}
              </ChoiceButton>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {PARTICLE_DIRECTION_OPTIONS.map((opt) => (
              <ChoiceButton
                selected={(value.direction ?? "down") === opt.id}
                size="md"
                className="text-xs"
                key={opt.id}
                onClick={() => onChange({ direction: opt.id })}
              >
                {opt.label}
              </ChoiceButton>
            ))}
          </div>
          <label className="flex items-center gap-3 text-xs text-[var(--tool-ink-muted)]">
            양
            <Range
              min={1}
              max={100}
              value={value.amount ?? 50}
              onChange={(e) => onChange({ amount: Number(e.target.value) })}
              className="flex-grow"
            />
            <span className="w-8 shrink-0 text-right font-mono">{value.amount ?? 50}</span>
          </label>
          <label className="flex items-center gap-3 text-xs text-[var(--tool-ink-muted)]">
            불투명도
            <Range
              min={0}
              max={100}
              value={Math.round((value.opacity ?? 1) * 100)}
              onChange={(e) => onChange({ opacity: Number(e.target.value) / 100 })}
              className="flex-grow"
            />
            <span className="w-8 shrink-0 text-right font-mono">{Math.round((value.opacity ?? 1) * 100)}%</span>
          </label>
          <label className="flex items-center gap-3 text-xs text-[var(--tool-ink-muted)]">
            색상
            <input
              type="color"
              value={value.color ?? "#ffffff"}
              onChange={(e) => onChange({ color: e.target.value })}
              className="h-8 w-14 rounded border border-[var(--tool-hairline)] bg-transparent"
            />
          </label>
        </>
      )}
    </div>
  );
}

/** 카드·위젯 그림자 고르기. "프리셋 기본"은 이 단계에서 안 건드린 상태(프리셋 값을 따름). */
const SHADOW_OPTIONS: { id: string; label: string; value: string | null }[] = [
  { id: "preset", label: "프리셋 기본", value: null },
  { id: "none", label: "없음", value: null },
  { id: "soft", label: "은은하게", value: "0 2px 8px rgba(0,0,0,0.08)" },
  { id: "float", label: "둥실 떠 있게", value: "0 10px 28px rgba(0,0,0,0.14)" },
  { id: "paper", label: "종이 겹침", value: "3px 4px 0 rgba(0,0,0,0.08)" },
  { id: "hard", label: "딱딱한 그림자", value: "4px 4px 0 var(--pa-ink)" },
];

export interface ScopeTab {
  label: string;
  href?: string;
  active?: boolean;
}

interface ThemeEditorProps {
  scope: LayoutScope;
  targetId: string;
  /** 상단 단계 탭: 홈 → 페어 → 글, 다른 단계로 바로 이동하는 용도. 홈·페어는 서로 독립, 글은 프리셋을 안 고르면 페어를 따른다. */
  scopeTabs: ScopeTab[];
  fullDoc: LayoutDocument;
  saveName: string;
  introText: React.ReactNode;
  backHref: string;
  /** "다른 페이지에서 테마 불러오기" 드롭다운에 보여줄 목록. 비우면 그 섹션 자체를 숨긴다. */
  themeSources?: ThemeSource[];
  /** 글 테마에서만: 이 글이 속한 페어의 테마 원본. 비운 항목이 이걸 따른다. */
  parentTheme?: ThemeOverrides;
  /** 프리셋 목록 맨 앞 "○○ 따름" 버튼에 쓸 이름(예: "페어(유진과 태오)"). */
  parentLabel?: string;
}

export function ThemeEditor({
  scope,
  targetId,
  scopeTabs,
  fullDoc,
  saveName,
  introText,
  backHref,
  themeSources = [],
  parentTheme,
  parentLabel,
}: ThemeEditorProps) {
  const history = useHistory<ThemeOverrides>(fullDoc.theme);
  const theme = history.current;
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  /** 오른쪽 미리보기: 테마 견본 / 실제 페이지(커스텀 CSS 확인용). */
  const [previewSource, setPreviewSource] = useState<"sample" | "page">("sample");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingOgImage, setUploadingOgImage] = useState(false);
  const ogImageInputRef = useRef<HTMLInputElement>(null);
  const [importSourceKey, setImportSourceKey] = useState("");
  const [importing, setImporting] = useState(false);
  const og = theme.og ?? {};

  async function handleImportTheme() {
    const source = themeSources.find((s) => `${s.scope}:${s.targetId}` === importSourceKey);
    if (!source) return;
    setImporting(true);
    setError(null);
    const res = await fetch(`/api/admin/layout?scope=${source.scope}&targetId=${encodeURIComponent(source.targetId)}`);
    setImporting(false);
    if (!res.ok) {
      setError("테마를 불러오지 못했어요.");
      return;
    }
    const body = (await res.json()) as { doc: LayoutDocument };
    history.set(body.doc.theme ?? {});
  }

  function setOg(patch: Partial<NonNullable<ThemeOverrides["og"]>>) {
    history.set({ ...theme, og: { ...og, ...patch } });
  }

  const particles = theme.particles ?? {};
  const particleMouse: ParticleSetting = {
    enabled: false,
    kind: "sparkle",
    direction: "down",
    amount: 50,
    color: "#ffffff",
    opacity: 1,
    ...particles.mouse,
  };
  const particleBg: ParticleSetting = {
    enabled: false,
    kind: "snow",
    direction: "down",
    amount: 50,
    color: "#ffffff",
    opacity: 1,
    ...particles.background,
  };

  function setParticle(target: "mouse" | "background", patch: Partial<ParticleSetting>) {
    const base = target === "mouse" ? particleMouse : particleBg;
    history.set({
      ...theme,
      particles: { ...particles, [target]: { ...base, ...patch } },
    });
  }

  async function handleOgImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingOgImage(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploadingOgImage(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "이미지 업로드에 실패했어요.");
      return;
    }
    const asset = (await res.json()) as { pathname: string };
    setOg({ imagePath: asset.pathname });
  }

  // 이 단계가 실제로 보이는 모습: 고른 프리셋(없으면 미니멀) 위에 덮어쓴 값. 글은 프리셋을 안 골랐으면 페어 테마가 바탕.
  const merged = mergeThemes(theme, parentTheme);
  const colors = theme.colors ?? {};
  // 안 건드린 항목의 입력창 placeholder는 "이 단계가 지금 실제로 어떤 값으로 보이는지"를 보여준다.
  const effectiveColors = merged.colors ?? {};
  const fonts = theme.fonts ?? {};
  const effectiveFonts = merged.fonts ?? {};

  // 실제 페이지 미리보기로 열 주소, AI 지침에 적을 페이지 이름.
  const pageHref = scope === "home" ? "/" : scope === "pair" ? `/pairs/${targetId}` : `/posts/${targetId}`;
  const pageLabel = scope === "home" ? "홈" : (scopeTabs.find((t) => t.active)?.label ?? saveName);

  function setColor(key: keyof NonNullable<ThemeOverrides["colors"]>, value: string | undefined) {
    history.set({ ...theme, colors: { ...colors, [key]: value } });
  }

  function setFont(key: keyof NonNullable<ThemeOverrides["fonts"]>, value: string) {
    history.set({ ...theme, fonts: { ...fonts, [key]: value || undefined } });
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/layout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ scope, targetId, name: saveName, doc: { ...fullDoc, theme } }),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "저장에 실패했어요.");
      return;
    }
    history.markSaved();
  }

  return (
    <ToolRoot className="flex h-screen flex-col">
      <ParticleEffects settings={merged.particles} />
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--tool-hairline)] px-4">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">테마 편집</span>
          <div className="flex gap-1">
            {scopeTabs.map((tab) =>
              tab.href && !tab.active ? (
                <a
                  key={tab.label}
                  href={tab.href}
                  className="flex h-9 items-center rounded-full px-3.5 text-sm font-medium text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
                >
                  {tab.label}
                </a>
              ) : (
                <button
                  key={tab.label}
                  type="button"
                  disabled={!tab.href}
                  className={`h-9 rounded-full px-3.5 text-sm font-medium ${
                    tab.active
                      ? "bg-[var(--tool-surface-2)] text-[var(--tool-ink)]"
                      : "text-[var(--tool-ink-subtle)] opacity-40"
                  }`}
                >
                  {tab.label}
                </button>
              ),
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href={backHref} className="flex h-10 items-center rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] px-3.5 text-sm font-medium">
            나가기
          </a>
          <Button
            onClick={() => history.set({})}
            size="lg"
            className="font-medium"
          >
            이 단계 초기화
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || history.dirtyCount === 0}
            variant="primary"
            size="lg"
          >
            {saving ? "저장 중..." : "저장"}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex w-[460px] shrink-0 flex-col gap-6 overflow-y-auto border-r border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-6">
          <div className="rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-4 text-sm leading-relaxed text-[var(--tool-ink-muted)]">
            {introText}
          </div>

          {error && <div className="rounded-lg border border-red-900 bg-red-950/40 px-3 py-2 text-sm text-red-300">{error}</div>}

          {themeSources.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-4">
              <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
                다른 페이지에서 테마 불러오기
              </span>
              <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
                고른 페이지의 테마 전체를 그대로 가져와서 지금 이 단계를 덮어써요. 저장 전이라 마음에 안 들면
                &ldquo;이 단계 초기화&rdquo;나 되돌리기로 취소할 수 있어요.
              </p>
              <div className="flex gap-2">
                <Select
                  value={importSourceKey}
                  onChange={(e) => setImportSourceKey(e.target.value)}
                  className="flex-grow"
                >
                  <option value="">페이지를 고르세요</option>
                  {themeSources.map((s) => (
                    <option key={`${s.scope}:${s.targetId}`} value={`${s.scope}:${s.targetId}`}>
                      {s.label}
                    </option>
                  ))}
                </Select>
                <Button
                  onClick={handleImportTheme}
                  disabled={!importSourceKey || importing}
                  size="md"
                  className="shrink-0 font-medium"
                >
                  {importing ? "불러오는 중…" : "불러오기"}
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">스타일 프리셋</span>
            <div className="grid grid-cols-3 gap-3">
              {parentTheme && (
                <button
                  type="button"
                  onClick={() => history.set({})}
                  className={`rounded-xl border p-3 text-left ${
                    !theme.preset ? "border-[var(--tool-primary)]" : "border-[var(--tool-hairline)]"
                  } bg-[var(--tool-surface-2)]`}
                >
                  <div className="text-sm font-medium">{parentLabel ?? "위 단계"} 따름</div>
                  <div className="mt-1 text-xs text-[var(--tool-ink-subtle)]">비운 항목은 그 테마 그대로</div>
                </button>
              )}
              {STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => history.set({ preset: preset.id })}
                  className={`rounded-xl border p-3 text-left ${
                    (parentTheme ? theme.preset : (theme.preset ?? "minimal")) === preset.id
                      ? "border-[var(--tool-primary)]"
                      : "border-[var(--tool-hairline)]"
                  } bg-[var(--tool-surface-2)]`}
                >
                  <div className="text-sm font-medium">{preset.label}</div>
                  <div className="mt-1 text-xs text-[var(--tool-ink-subtle)]">{preset.description}</div>
                </button>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
              프리셋은 시작점이에요. 고른 뒤 아래 항목을 하나씩 덮어쓸 수 있어요.
            </p>
          </div>

          <div className="h-px bg-[var(--tool-hairline)]" />

          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">색</span>
            <span className="text-xs text-[var(--tool-ink-subtle)]">기본</span>
            <ColorField label="바탕" value={colors.background} placeholder={effectiveColors.background ?? BASE_THEME_DEFAULTS.background} onChange={(v) => setColor("background", v)} />
            <ColorField label="종이" value={colors.paper} placeholder={effectiveColors.paper ?? BASE_THEME_DEFAULTS.paper} onChange={(v) => setColor("paper", v)} />
            <ColorField label="글자" value={colors.ink} placeholder={effectiveColors.ink ?? BASE_THEME_DEFAULTS.ink} onChange={(v) => setColor("ink", v)} />
            <ColorField label="포인트" value={colors.accent} placeholder={effectiveColors.accent ?? BASE_THEME_DEFAULTS.accent} onChange={(v) => setColor("accent", v)} />
            <span className="mt-2 text-xs text-[var(--tool-ink-subtle)]">세부 (비우면 위의 기본 색에서 자동으로 정해져요)</span>
            <ColorField label="선·테두리" value={colors.line} placeholder={effectiveColors.line ?? "#EAE7E1"} onChange={(v) => setColor("line", v)} />
            <ColorField label="위젯 카드" value={colors.card} placeholder={effectiveColors.card ?? effectiveColors.paper ?? BASE_THEME_DEFAULTS.paper} onChange={(v) => setColor("card", v)} />
            <ColorField label="버튼" value={colors.button} placeholder={effectiveColors.button ?? effectiveColors.accent ?? BASE_THEME_DEFAULTS.accent} onChange={(v) => setColor("button", v)} />
            <ColorField label="버튼 글자" value={colors.buttonInk} placeholder={effectiveColors.buttonInk ?? "#FFFFFF"} onChange={(v) => setColor("buttonInk", v)} />
            <span className="mt-2 text-xs text-[var(--tool-ink-subtle)]">말풍선</span>
            <ColorField label="말풍선 상대" value={colors.bubbleCharacter} placeholder={effectiveColors.bubbleCharacter ?? BASE_THEME_DEFAULTS.bubbleCharacter} onChange={(v) => setColor("bubbleCharacter", v)} />
            <ColorField label="말풍선 유저" value={colors.bubbleUser} placeholder={effectiveColors.bubbleUser ?? BASE_THEME_DEFAULTS.bubbleUser} onChange={(v) => setColor("bubbleUser", v)} />
          </div>

          <div className="h-px bg-[var(--tool-hairline)]" />

          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">글꼴</span>
            <div className="rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3 text-xs leading-relaxed text-[var(--tool-ink-muted)]">
              도구 UI는 <strong className="text-[var(--tool-ink)]">SUIT</strong>로 고정이에요. 여기서 고르는 글꼴은 읽는 면에만 적용돼요.
            </div>
            {(["heading", "body", "hand"] as const).map((slot) => (
              <div key={slot} className="flex items-center gap-3">
                <span className="w-14 shrink-0 text-sm text-[var(--tool-ink-muted)]">
                  {slot === "heading" ? "제목" : slot === "body" ? "본문" : "손글씨"}
                </span>
                <Select
                  value={fonts[slot] ?? ""}
                  onChange={(e) => setFont(slot, e.target.value)}
                  className="flex-grow"
                >
                  <option value="">
                    {THEME_FONTS.find((f) => f.id === effectiveFonts[slot])?.label ?? "기본값"} 따름
                  </option>
                  {THEME_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>

          <div className="h-px bg-[var(--tool-hairline)]" />

          <BackgroundField
            value={theme.background}
            effective={merged.background}
            canInherit={Boolean(parentTheme)}
            onChange={(background) => history.set({ ...theme, background })}
            onError={setError}
          />

          <div className="h-px bg-[var(--tool-hairline)]" />

          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">바탕 질감</span>
            <div className="grid grid-cols-5 gap-2">
              {TEXTURE_OPTIONS.map((t) => (
                <ChoiceButton
                  selected={(merged.texture ?? null) === (t.id === "none" ? null : t.id)}
                  className="h-11"
                  key={t.id}
                  onClick={() => history.set({ ...theme, texture: t.id === "none" ? null : t.id })}
                >
                  {t.label}
                </ChoiceButton>
              ))}
            </div>

            {merged.texture === "aurora" && (
              <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
                <span className="text-xs text-[var(--tool-ink-subtle)]">오로라 색 얼룩 4개</span>
                {(
                  [
                    { key: "a" as const, label: "얼룩 1", placeholder: "#ffffff" },
                    { key: "b" as const, label: "얼룩 2", placeholder: "#8cb4ff" },
                    { key: "c" as const, label: "얼룩 3", placeholder: "#ff9ede" },
                    { key: "d" as const, label: "얼룩 4", placeholder: "#a0ffd6" },
                  ]
                ).map((blob) => (
                  <ColorField
                    key={blob.key}
                    label={blob.label}
                    value={theme.auroraColors?.[blob.key]}
                    placeholder={merged.auroraColors?.[blob.key] ?? blob.placeholder}
                    onChange={(v) =>
                      history.set({ ...theme, auroraColors: { ...theme.auroraColors, [blob.key]: v } })
                    }
                  />
                ))}
              </div>
            )}

            <Field inline>
              <span className="w-20 shrink-0">모서리</span>
              <Range
                min={0}
                max={24}
                value={merged.radius ?? 2}
                onChange={(e) => history.set({ ...theme, radius: Number(e.target.value) })}
                className="flex-grow"
              />
              <span className="w-10 shrink-0 font-mono text-xs">{merged.radius ?? 2}px</span>
            </Field>

            <Field inline>
              <span className="w-20 shrink-0">테두리 굵기</span>
              <Range
                min={0}
                max={6}
                value={theme.borderWidth !== undefined ? theme.borderWidth : (merged.borderWidth ?? 1)}
                onChange={(e) => history.set({ ...theme, borderWidth: Number(e.target.value) })}
                className="flex-grow"
              />
              <span className="w-10 shrink-0 font-mono text-xs">
                {theme.borderWidth !== undefined ? theme.borderWidth : (merged.borderWidth ?? 1)}px
              </span>
            </Field>

            <Field inline>
              <span className="w-20 shrink-0">기울임</span>
              <Range
                min={-10}
                max={10}
                value={merged.tilt ?? 0}
                onChange={(e) => history.set({ ...theme, tilt: Number(e.target.value) })}
                className="flex-grow"
              />
              <span className="w-10 shrink-0 font-mono text-xs">{merged.tilt ?? 0}°</span>
            </Field>

            <Field inline>
              <span className="w-20 shrink-0">블러</span>
              <Range
                min={0}
                max={40}
                value={blurPx(theme.blur !== undefined ? theme.blur : merged.blur)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  history.set({ ...theme, blur: v === 0 ? null : `blur(${v}px) saturate(180%)` });
                }}
                className="flex-grow"
              />
              <span className="w-10 shrink-0 font-mono text-xs">
                {blurPx(theme.blur !== undefined ? theme.blur : merged.blur)}px
              </span>
            </Field>

            <Field as="div">
              그림자
              <div className="grid grid-cols-3 gap-1.5">
                {SHADOW_OPTIONS.map((opt) => {
                  const active = opt.id === "preset" ? theme.shadow === undefined : theme.shadow === opt.value;
                  return (
                    <ChoiceButton
                      selected={active}
                      size="md"
                      className="text-xs"
                      key={opt.id}
                      onClick={() => history.set({ ...theme, shadow: opt.id === "preset" ? undefined : opt.value })}
                    >
                      {opt.label}
                    </ChoiceButton>
                  );
                })}
              </div>
            </Field>
          </div>

          <div className="h-px bg-[var(--tool-hairline)]" />

          <PageDecorField
            value={theme.decor}
            effective={merged.decor}
            onChange={(decor) => {
              history.set({ ...theme, decor });
              setPreviewSource("page");
            }}
            onError={setError}
          />

          <div className="h-px bg-[var(--tool-hairline)]" />

          <CustomCssField
            value={theme.customCss}
            onChange={(customCss) => history.set({ ...theme, customCss })}
            onError={setError}
            pageLabel={pageLabel}
            inheritsFrom={parentTheme?.customCss?.trim() && !theme.preset ? (parentLabel ?? "위 단계") : undefined}
            onShowRealPreview={() => setPreviewSource("page")}
          />

          <div className="h-px bg-[var(--tool-hairline)]" />

          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
              링크 공유 미리보기(오픈 그래프)
            </span>
            <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
              카카오톡·디스코드 등에 이 페이지 주소를 붙여넣었을 때 뜨는 미리보기예요. 안 건드리면
              실제 제목·요약·커버 이미지를 그대로 써요.
            </p>
            <Field>
              제목
              <TextInput
                value={og.title ?? ""}
                onChange={(e) => setOg({ title: e.target.value || undefined })}
                placeholder="비우면 실제 제목"
              />
            </Field>
            <Field>
              설명
              <TextArea
                value={og.description ?? ""}
                onChange={(e) => setOg({ description: e.target.value || undefined })}
                placeholder="비우면 실제 요약"
                rows={2}
                className="px-2 py-1.5"
              />
            </Field>
            <Field as="div">
              공유 이미지
              <div className="flex items-center gap-3">
                {og.imagePath ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={fileUrl(og.imagePath)}
                    alt=""
                    className="h-14 w-14 rounded border border-[var(--tool-hairline)] object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded border border-dashed border-[var(--tool-hairline)] text-[10px] text-[var(--tool-ink-subtle)]">
                    비우면 커버
                  </div>
                )}
                <Button
                  onClick={() => ogImageInputRef.current?.click()}
                  disabled={uploadingOgImage}
                  size="md"
                >
                  {uploadingOgImage ? "올리는 중…" : "이미지 올리기"}
                </Button>
                {og.imagePath && (
                  <button
                    type="button"
                    onClick={() => setOg({ imagePath: undefined })}
                    className="text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
                  >
                    지우기
                  </button>
                )}
              </div>
              <input ref={ogImageInputRef} type="file" accept="image/*" hidden onChange={handleOgImageChange} />
            </Field>
          </div>

          <div className="h-px bg-[var(--tool-hairline)]" />

          <div className="flex flex-col gap-4">
            <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
              파티클 꾸미기 효과(이 페이지에서만)
            </span>
            <ParticleGroup
              label="마우스 이펙트 — 커서를 따라다녀요"
              value={particleMouse}
              onChange={(patch) => setParticle("mouse", patch)}
            />
            <ParticleGroup
              label="배경 이펙트 — 화면 전체에 은은하게 떠다녀요"
              value={particleBg}
              onChange={(patch) => setParticle("background", patch)}
            />
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-4 p-6">
          <div className="flex items-center justify-between">
            <PillTabs
              options={[
                { id: "sample", label: "테마 견본" },
                { id: "page", label: "실제 페이지" },
              ]}
              value={previewSource}
              onChange={setPreviewSource}
            />
            <PillTabs options={PREVIEW_MODES} value={previewMode} onChange={setPreviewMode} />
          </div>

          {previewSource === "page" ? (
            <RealPagePreview
              pageHref={pageHref}
              css={merged.customCss}
              themeVars={themeCssVars(merged)}
              decor={merged.decor}
              accent={merged.colors?.accent ?? BASE_THEME_DEFAULTS.accent}
              mobile={previewMode === "mobile"}
            />
          ) : (
            <div className="flex-grow overflow-auto rounded-2xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-6">
              <ThemePreview theme={merged} previewMode={previewMode} scope={scope} />
            </div>
          )}

          <div className="rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] px-5 py-4 text-sm leading-relaxed text-[var(--tool-ink-muted)]">
            도구 UI는 이 다크 시스템으로 고정이고, 안쪽 미리보기만 테마를 따라요. 편집 중에 둘이 헷갈리지 않아요.
          </div>
        </div>
      </div>
    </ToolRoot>
  );
}
