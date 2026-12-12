import type { ReactNode } from "react";
import type { SiteSettings } from "@/lib/decor";
import type { ThemeOverrides } from "@/lib/layout/types";
import { themeCssVars } from "@/lib/layout/theme-vars";
import { BASE_THEME_DEFAULTS } from "@/lib/layout/defaults";
import { SiteHeader, type Crumb } from "@/components/site/SiteHeader";
import { ParticleEffects } from "@/components/effects/ParticleEffects";
import { PageBackground } from "@/components/effects/PageBackground";
import { PageDecor } from "@/components/effects/PageDecor";
import { SkinStyles } from "@/components/site/SkinStyles";
import { fileUrl } from "@/config/paths";
import { DEFAULT_SITE_TITLE } from "@/config/site";

/** 사이트 이름(비워 두면 기본 이름). */
export function siteTitleOf(settings: SiteSettings): string {
  return settings.siteTitle || DEFAULT_SITE_TITLE;
}

/** 브라우저 탭 아이콘(사이트 설정에서 올린 것). 없으면 기본 favicon.ico. */
export function siteIcons(settings: SiteSettings): { icon: string } | undefined {
  return settings.faviconPath ? { icon: fileUrl(settings.faviconPath) } : undefined;
}

/**
 * 읽는 면(홈·페어·글) 공통 틀 — 테마 변수, 스킨 CSS, 페이지 장식·파티클·배경, 메뉴바를 한곳에서 깐다(리팩토링 R6-나).
 * 새 페이지 장식(테마 항목)을 더하면 여기 한 곳만 고친다. 안쪽 본문(main·article)은 children으로 받는다.
 */
export function PageShell({
  page,
  postId,
  pairId,
  theme,
  siteSettings,
  admin,
  crumbs,
  editHref,
  themeHref,
  children,
}: {
  page: "home" | "pair" | "post";
  postId?: string;
  pairId?: string;
  /** 물려받기까지 마친 테마(mergeThemes 결과). */
  theme: ThemeOverrides;
  siteSettings: SiteSettings;
  admin: boolean;
  /** 메뉴바에서 사이트 이름 옆에 붙는 경로(페어·글). */
  crumbs?: Crumb[];
  editHref: string;
  themeHref: string;
  children: ReactNode;
}) {
  return (
    <div
      className="content-surface pa-page min-h-screen"
      data-page={page}
      data-post-id={postId}
      data-pair-id={pairId}
      data-nav={theme.decor?.nav}
      data-enter={theme.decor?.enter}
      data-frame={theme.decor?.frame}
      style={themeCssVars(theme)}
    >
      <SkinStyles css={theme.customCss} />
      <PageDecor
        decor={theme.decor}
        accent={theme.colors?.accent ?? BASE_THEME_DEFAULTS.accent}
        siteTitle={siteTitleOf(siteSettings)}
      />
      <ParticleEffects settings={theme.particles} />
      <PageBackground setting={theme.background} />
      <SiteHeader
        crumbs={crumbs}
        admin={admin}
        editHref={editHref}
        themeHref={themeHref}
        siteTitle={siteSettings.siteTitle}
        friendLinks={siteSettings.friendLinks}
        navAsciiArt={siteSettings.navAsciiArt}
      />
      {children}
    </div>
  );
}
