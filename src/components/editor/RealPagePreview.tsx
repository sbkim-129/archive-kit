"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { PageDecor } from "@/lib/layout/types";
import { safeSkinCss } from "@/lib/skin/sanitize";
import { DECOR_PREVIEW_MESSAGE, DECOR_READY_MESSAGE } from "@/lib/layout/page-decor";

const DRAFT_STYLE_ID = "pa-skin-draft";
const MOBILE_WIDTH = 390;

/**
 * 테마 편집의 "실제 페이지" 미리보기. 진짜 페이지를 ?noskin=preview로 열어(저장된 CSS는 끄고)
 * 그 안에 편집 중인 CSS와 색·글꼴 변수를 직접 넣고, 페이지 전체 장식은 메시지로 보내 바꿔 그리게 한다.
 * 배경 이미지·파티클처럼 변수로 안 되는 항목은 저장된 값 그대로 보인다.
 */
export function RealPagePreview({
  pageHref,
  css,
  themeVars,
  decor,
  accent,
  mobile,
}: {
  pageHref: string;
  css: string | undefined;
  themeVars: CSSProperties;
  decor: PageDecor | undefined;
  accent: string;
  mobile: boolean;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const src = `${pageHref}${pageHref.includes("?") ? "&" : "?"}noskin=preview`;

  const applyDraft = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc?.head) return;
    let style = doc.getElementById(DRAFT_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = doc.createElement("style");
      style.id = DRAFT_STYLE_ID;
      doc.head.appendChild(style);
    }
    style.textContent = css ? safeSkinCss(css) : "";
    const page = doc.querySelector<HTMLElement>(".pa-page");
    if (page) {
      for (const [key, value] of Object.entries(themeVars)) {
        if (typeof value === "string") page.style.setProperty(key, value);
      }
    }
    iframeRef.current?.contentWindow?.postMessage(
      { type: DECOR_PREVIEW_MESSAGE, decor, accent },
      window.location.origin,
    );
  }, [css, themeVars, decor, accent]);

  // 미리보기 페이지가 화면을 다 준비하면(장식 받을 준비) 알려 온다 — 그때 한 번 더 보낸다.
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin === window.location.origin && e.data?.type === DECOR_READY_MESSAGE) applyDraft();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [applyDraft]);

  useEffect(() => {
    const timer = window.setTimeout(applyDraft, 250);
    return () => window.clearTimeout(timer);
  }, [applyDraft]);

  return (
    <div className="flex min-h-0 flex-grow flex-col gap-2">
      <div className="flex items-center justify-between text-xs text-[var(--tool-ink-subtle)]">
        <span>저장된 배치에 지금 고친 색·글꼴·CSS를 입혀 보여줘요.</span>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="rounded-md px-2 py-1 hover:text-[var(--tool-ink)]"
        >
          새로고침
        </button>
      </div>
      <div className="flex min-h-0 flex-grow justify-center overflow-auto rounded-2xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)]">
        <iframe
          key={`${src}#${reloadKey}`}
          ref={iframeRef}
          src={src}
          title="실제 페이지 미리보기"
          onLoad={applyDraft}
          className="h-full min-h-[480px] border-0 bg-white"
          style={{ width: mobile ? MOBILE_WIDTH : "100%" }}
        />
      </div>
    </div>
  );
}
