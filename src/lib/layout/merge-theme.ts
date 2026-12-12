import { DEFAULT_PRESET } from "@/config/presets";
import { PRESET_STYLE_DEFAULTS } from "@/config/preset-styles";
import type { ThemeOverrides } from "./types";

/** 한 단계의 테마를 바탕(base) 위에 덮어쓴다. 이 단계가 직접 손댄 값만 바뀐다. */
function applyOverrides(base: ThemeOverrides, theme: ThemeOverrides | undefined): ThemeOverrides {
  const result: ThemeOverrides = {
    preset: base.preset,
    colors: { ...base.colors },
    fonts: { ...base.fonts },
    texture: base.texture,
    auroraColors: base.auroraColors ? { ...base.auroraColors } : undefined,
    radius: base.radius,
    shadow: base.shadow,
    blur: base.blur,
    borderWidth: base.borderWidth,
    tilt: base.tilt,
    narrationStyle: base.narrationStyle,
    contentWidth: base.contentWidth,
    background: base.background,
    customCss: base.customCss,
    decor: base.decor ? { ...base.decor } : undefined,
  };

  if (theme?.colors) result.colors = { ...result.colors, ...theme.colors };
  if (theme?.fonts) result.fonts = { ...result.fonts, ...theme.fonts };
  if (theme?.texture !== undefined) result.texture = theme.texture;
  if (theme?.auroraColors) result.auroraColors = { ...result.auroraColors, ...theme.auroraColors };
  if (theme?.radius !== undefined) result.radius = theme.radius;
  if (theme?.shadow !== undefined) result.shadow = theme.shadow;
  if (theme?.blur !== undefined) result.blur = theme.blur;
  if (theme?.borderWidth !== undefined) result.borderWidth = theme.borderWidth;
  if (theme?.tilt !== undefined) result.tilt = theme.tilt;
  if (theme?.narrationStyle !== undefined) result.narrationStyle = theme.narrationStyle;
  if (theme?.contentWidth !== undefined) result.contentWidth = theme.contentWidth;
  if (theme?.background !== undefined) result.background = theme.background;
  // CSS는 덮어쓰지 않고 위 단계(페어) 것 뒤에 덧붙인다 — 글에서 한 줄만 고쳐도 페어 스킨이 사라지지 않게.
  if (theme?.customCss?.trim()) {
    result.customCss = base.customCss?.trim() ? `${base.customCss}\n\n${theme.customCss}` : theme.customCss;
  }
  if (theme?.decor) result.decor = { ...result.decor, ...theme.decor };
  if (theme?.og) result.og = { ...theme.og };
  if (theme?.particles) result.particles = { ...theme.particles };

  return result;
}

/**
 * 한 단계(홈·페어·글)의 실제 테마를 만든다. 프리셋이 먼저 바탕을 깔고, 그 위에 이 테마가 직접 손댄 값만 덮어쓴다.
 * 홈·페어는 서로 독립이다(고른 프리셋, 없으면 미니멀이 바탕). (DEV-SPEC 5장)
 *
 * 글은 parent(그 글이 속한 페어의 테마 원본)를 넘기면 비운 항목이 미니멀 대신 페어 테마를 따른다.
 * 단, 글에서 프리셋을 직접 고르면 그 프리셋이 새 바탕이 된다(프리셋은 "여기서부터 다시 시작"이라는 뜻).
 * 링크 미리보기(og)·파티클은 페이지마다 따로라서 물려받지 않는다.
 */
export function mergeThemes(theme?: ThemeOverrides, parent?: ThemeOverrides): ThemeOverrides {
  if (parent && !theme?.preset) {
    const { og: _og, particles: _particles, ...inherited } = mergeThemes(parent);
    void _og;
    void _particles;
    return applyOverrides(inherited, theme);
  }
  const chosenPreset = theme?.preset ?? DEFAULT_PRESET;
  return applyOverrides({ ...PRESET_STYLE_DEFAULTS[chosenPreset], preset: chosenPreset }, theme);
}
