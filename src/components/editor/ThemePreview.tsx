import type { CSSProperties } from "react";
import type { LayoutScope, ThemeOverrides } from "@/lib/layout/types";
import { BASE_THEME_DEFAULTS } from "@/lib/layout/defaults";
import { fontFamilyOf } from "@/config/fonts";
import { themeCssVars } from "@/lib/layout/theme-vars";
import { PageBackground } from "@/components/effects/PageBackground";

function themeStyle(theme: ThemeOverrides): CSSProperties & Record<string, string> {
  const c = theme.colors ?? {};
  const vars = themeCssVars(theme) as Record<string, string>;
  return {
    ...vars,
    "--pv-bg": c.background ?? BASE_THEME_DEFAULTS.background,
    "--pv-paper": c.paper ?? BASE_THEME_DEFAULTS.paper,
    "--pv-ink": c.ink ?? BASE_THEME_DEFAULTS.ink,
    "--pv-accent": c.accent ?? BASE_THEME_DEFAULTS.accent,
    "--pv-bubble-char": c.bubbleCharacter ?? BASE_THEME_DEFAULTS.bubbleCharacter,
    "--pv-bubble-user": c.bubbleUser ?? BASE_THEME_DEFAULTS.bubbleUser,
    fontFamily: fontFamilyOf(theme.fonts?.body) ?? "'Gowun Dodum', sans-serif",
    backgroundColor: "var(--pv-bg)",
    backgroundImage: "var(--pa-texture-image)",
    backgroundSize: "var(--pa-texture-size)",
    color: "var(--pv-ink)",
  };
}

function Divider() {
  return <div className="h-px" style={{ backgroundColor: "var(--pa-line)" }} />;
}

function MiniCard({ cardStyle, title, sub }: { cardStyle: CSSProperties; title: string; sub: string }) {
  return (
    <div className="flex-1 px-4 py-3.5" style={{ backgroundColor: "var(--pa-card, var(--pv-paper))", ...cardStyle }}>
      <div className="h-16 rounded-sm" style={{ backgroundColor: "var(--pv-ink)", opacity: 0.1 }} />
      <div className="mt-2.5 truncate text-[13px]" style={{ opacity: 0.85 }}>
        {title}
      </div>
      <div className="mt-1 truncate text-[11px]" style={{ opacity: 0.5 }}>
        {sub}
      </div>
    </div>
  );
}

function PostPreviewBody({ headingFont, cardStyle }: { headingFont: string; cardStyle: CSSProperties }) {
  return (
    <>
      <div className="flex flex-col gap-3.5">
        <div className="text-xs" style={{ color: "var(--pv-ink)", opacity: 0.6 }}>
          [페어 이름]
        </div>
        <div className="text-3xl" style={{ fontFamily: headingFont }}>
          [글 제목]
        </div>
        <div className="text-xs" style={{ color: "var(--pv-ink)", opacity: 0.45 }}>
          [날짜] · 채팅 로그 · [태그]
        </div>
      </div>

      <Divider />

      <p className="text-[13px] leading-loose" style={{ opacity: 0.85 }}>
        본문 글꼴이 이렇게 보여요. 기본값은 장식이 없는 미니멀이고, 프리셋을 바꾸면 종이나 그림자가 생겨요.
      </p>

      <div className="flex flex-col gap-4">
        <div
          className="max-w-[62%] self-start px-4.5 py-3.5"
          style={{ backgroundColor: "var(--pv-bubble-char)", ...cardStyle }}
        >
          <div className="mb-2 text-[11px]" style={{ opacity: 0.6 }}>
            [상대 캐릭터]
          </div>
          <div className="h-2.5 rounded-sm" style={{ backgroundColor: "var(--pv-ink)", opacity: 0.15 }} />
        </div>
        <div className="self-center text-xs" style={{ opacity: 0.45 }}>
          [나레이션]
        </div>
        <div
          className="max-w-[54%] self-end px-4.5 py-3.5"
          style={{ backgroundColor: "var(--pv-bubble-user)", ...cardStyle }}
        >
          <div className="mb-2 text-right text-[11px]" style={{ opacity: 0.6 }}>
            [유저 캐릭터]
          </div>
          <div className="h-2.5 rounded-sm" style={{ backgroundColor: "var(--pv-ink)", opacity: 0.15 }} />
        </div>
      </div>
    </>
  );
}

function PairPreviewBody({ headingFont, cardStyle }: { headingFont: string; cardStyle: CSSProperties }) {
  return (
    <>
      <div className="flex flex-col gap-3.5">
        <div className="text-4xl" style={{ fontFamily: headingFont }}>
          [페어 이름]
        </div>
        <div className="text-xs" style={{ color: "var(--pv-ink)", opacity: 0.55 }}>
          [상대 캐릭터] · [유저 캐릭터] · D+[000] · [키워드]
        </div>
      </div>

      <Divider />

      <div className="flex flex-col gap-2.5">
        <span className="text-xs" style={{ opacity: 0.5 }}>
          이 페어의 기록
        </span>
        <div className="flex gap-3">
          <MiniCard cardStyle={cardStyle} title="[글 제목 1]" sub="[날짜]" />
          <MiniCard cardStyle={cardStyle} title="[글 제목 2]" sub="[날짜]" />
        </div>
      </div>
    </>
  );
}

function HomePreviewBody({ headingFont, cardStyle }: { headingFont: string; cardStyle: CSSProperties }) {
  return (
    <>
      <div className="flex flex-col gap-3.5">
        <div className="text-4xl" style={{ fontFamily: headingFont }}>
          [사이트 이름]
        </div>
        <div className="text-[13px]" style={{ opacity: 0.6 }}>
          AI 캐릭터 채팅 로그와 페어별 서사를 보관하는 개인용 아카이브
        </div>
      </div>

      <Divider />

      <div className="flex flex-col gap-2.5">
        <span className="text-xs" style={{ opacity: 0.5 }}>
          페어 목록
        </span>
        <div className="flex gap-3">
          <MiniCard cardStyle={cardStyle} title="[페어 이름 1]" sub="[관계]" />
          <MiniCard cardStyle={cardStyle} title="[페어 이름 2]" sub="[관계]" />
        </div>
      </div>
    </>
  );
}

export function ThemePreview({
  theme,
  previewMode,
  scope = "post",
}: {
  theme: ThemeOverrides;
  previewMode: "desktop" | "mobile";
  /** 홈·페어·글마다 실제 화면과 비슷한 미리보기 내용을 보여준다. 안 주면 글(post) 기준. */
  scope?: LayoutScope;
}) {
  const headingFont = fontFamilyOf(theme.fonts?.heading) ?? "'Gowun Batang', serif";
  const cardStyle: CSSProperties = {
    borderRadius: "var(--pa-radius)",
    boxShadow: "var(--pa-shadow)",
    backdropFilter: "var(--pa-blur)",
    WebkitBackdropFilter: "var(--pa-blur)",
    borderStyle: "solid",
    borderWidth: "var(--pa-border-width)",
    borderColor: "var(--pa-line)",
  };

  return (
    <div
      className="relative isolate mx-auto flex flex-col gap-10 p-12 transition-[max-width]"
      style={{ ...themeStyle(theme), maxWidth: previewMode === "mobile" ? 390 : 720, borderRadius: "var(--pa-radius)" }}
    >
      <PageBackground setting={theme.background} fixed={false} />
      {scope === "home" ? (
        <HomePreviewBody headingFont={headingFont} cardStyle={cardStyle} />
      ) : scope === "pair" ? (
        <PairPreviewBody headingFont={headingFont} cardStyle={cardStyle} />
      ) : (
        <PostPreviewBody headingFont={headingFont} cardStyle={cardStyle} />
      )}

      <Divider />

      <div className="flex flex-wrap items-center gap-3">
        <span
          className="px-4 py-2.5 text-[13px]"
          style={{
            ...cardStyle,
            backgroundColor: "var(--pa-accent-filled, var(--pv-accent))",
            color: "var(--pa-button-ink, #fff)",
          }}
        >
          기본 버튼
        </span>
        <span
          className="border px-4 py-2.5 text-[13px]"
          style={{ borderColor: "var(--pv-accent)", color: "var(--pv-accent)", ...cardStyle }}
        >
          외곽선 버튼
        </span>
        <span
          className="border px-3.5 py-2.5 text-[13px]"
          style={{ borderColor: "var(--pv-ink)", opacity: 0.4, ...cardStyle }}
        >
          입력창
        </span>
      </div>
    </div>
  );
}
