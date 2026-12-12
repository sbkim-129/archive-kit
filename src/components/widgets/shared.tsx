import type { CSSProperties, ReactNode } from "react";

/**
 * 카드형 위젯 공통 스타일(테두리·배경·모서리·그림자·블러). 프리셋(글래스모피즘 등)이
 * 바꾸는 변수를 그대로 참조하므로, 위젯마다 색만 덧붙이면 된다.
 */
export const cardStyle: CSSProperties = {
  borderColor: "var(--pa-line)",
  borderWidth: "var(--pa-border-width)",
  // 위젯 카드 배경은 테마의 "위젯 카드" 색, 안 정했으면 종이색.
  backgroundColor: "var(--pa-card, var(--pa-paper))",
  borderRadius: "var(--pa-radius)",
  boxShadow: "var(--pa-shadow)",
  backdropFilter: "var(--pa-blur)",
  WebkitBackdropFilter: "var(--pa-blur)",
};

export type TextAlign = "left" | "center" | "right";

export interface TextAlignConfig {
  /** 비우면 왼쪽 정렬. */
  align?: TextAlign;
}

export interface WidgetChromeConfig {
  /** true면 카드 배경·테두리 없이 내용만 보인다. */
  hideBackground?: boolean;
  /** true면 위젯 이름(맨 위 캡션) 줄을 숨긴다. */
  hideLabel?: boolean;
}

/** hideBackground면 빈 스타일, 아니면 cardStyle 그대로. Render의 style={...}에 그대로 쓴다. */
export function widgetCardStyle(config: WidgetChromeConfig): CSSProperties {
  return config.hideBackground ? {} : cardStyle;
}

/** className에 "border" 토큰이 있는 카드형 위젯에서, hideBackground일 때 테두리 클래스만 뺀다. */
export function widgetCardClassName(base: string, config: WidgetChromeConfig): string {
  if (!config.hideBackground) return base;
  return base
    .split(" ")
    .filter((token) => token !== "border")
    .join(" ");
}

/** 위젯 맨 위 이름(캡션) 줄. hideLabel이면 아예 안 그린다. */
export function WidgetLabel({
  config,
  children,
  className = "text-[11px] tracking-wide",
}: {
  config: WidgetChromeConfig;
  children: ReactNode;
  className?: string;
}) {
  if (config.hideLabel) return null;
  return (
    <span className={className} style={{ color: "var(--pa-ink-faint)" }}>
      {children}
    </span>
  );
}

export type WidgetMediaLayout = "side" | "top" | "background";

export interface MediaLayoutConfig {
  /** 비우면 "side"(이미지가 글 옆에). "background"는 이미지가 없거나 숨겨져 있으면 side처럼 보인다. */
  mediaLayout?: WidgetMediaLayout;
}

export interface LinkConfig {
  /** 비우면 링크 없음. */
  linkUrl?: string;
  /** true면 새 탭으로 연다. */
  linkNewTab?: boolean;
}

/** "example.com"처럼 프로토콜 없이 적어도 되게, 그리고 사이트 안 주소("/pairs/...")는 그대로 쓰게 정리한다. */
export function normalizeLinkUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `https://${trimmed}`;
}

/**
 * linkUrl이 있으면 <a>로 감싼다. disabled(편집 화면에서 안쪽에 더블클릭 편집 텍스트가 있을 때)면
 * 링크가 있어도 일반 div로 보여준다 — 안 그러면 더블클릭으로 고치려는 첫 클릭에 페이지가 먼저 넘어간다.
 */
export function Linkable({
  config,
  className,
  style,
  disabled,
  children,
}: {
  config: LinkConfig;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  children: ReactNode;
}) {
  if (!config.linkUrl || disabled) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <a
      href={normalizeLinkUrl(config.linkUrl)}
      target={config.linkNewTab ? "_blank" : undefined}
      rel={config.linkNewTab ? "noopener noreferrer" : undefined}
      className={className}
      style={{ ...style, display: "block" }}
    >
      {children}
    </a>
  );
}

/** 페어를 못 찾았거나 아직 안 골랐을 때 위젯 자리에 보여주는 안내. */
export function WidgetPlaceholder({ text }: { text: string }) {
  return (
    <div
      className="flex h-full w-full items-center justify-center border border-dashed px-3 text-center text-xs"
      style={{ borderColor: "var(--pa-line)", color: "var(--pa-ink-faint)", borderRadius: "var(--pa-radius)" }}
    >
      {text}
    </div>
  );
}
