"use client";

import { useEffect, useState } from "react";
import type { PageDecor } from "@/lib/layout/types";
import { assetUrl, decorCss, DECOR_PREVIEW_MESSAGE, DECOR_READY_MESSAGE } from "@/lib/layout/page-decor";
import { PageIntro } from "./PageIntro";

interface DecorState {
  decor: PageDecor | undefined;
  accent: string;
}

/**
 * 페이지 전체 장식(커서·틀·덮개·인트로·스크롤 막대)을 그린다. 메뉴바 모양·등장 효과는 .pa-page의 data-속성과
 * globals.css가 맡는다. 테마 편집 미리보기(?noskin=preview)에서는 편집 화면이 보내는 장식으로 바꿔 그린다.
 */
export function PageDecorLayer({ decor, accent, siteTitle }: DecorState & { siteTitle: string }) {
  const [draft, setDraft] = useState<DecorState | null>(null);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("noskin") !== "preview") return;
    // 미리보기 페이지인지는 주소를 봐야 알 수 있어서 effect 안에서 정한다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreview(true);
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.data?.type !== DECOR_PREVIEW_MESSAGE) return;
      const next = e.data as DecorState & { type: string };
      setDraft({ decor: next.decor, accent: next.accent });
      // 메뉴바 모양·등장 효과·틀 여백은 .pa-page 속성으로 정해지므로 같이 바꿔 준다.
      const page = document.querySelector<HTMLElement>(".pa-page");
      if (page) {
        for (const [attr, value] of [
          ["nav", next.decor?.nav],
          ["enter", next.decor?.enter],
          ["frame", next.decor?.frame],
        ] as const) {
          if (value) page.dataset[attr] = value;
          else delete page.dataset[attr];
        }
      }
    }
    window.addEventListener("message", onMessage);
    window.parent?.postMessage({ type: DECOR_READY_MESSAGE }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const active = draft ?? { decor, accent };
  const d = active.decor;
  const css = decorCss(d, active.accent);
  const overlayImage = d?.overlay === "image" ? assetUrl(d.overlayImagePath) : null;
  const intro = d?.intro && d.intro !== "none" ? d.intro : null;
  const introText = d?.introText?.trim() || siteTitle;

  return (
    <>
      {css && <style data-pa-decor="" dangerouslySetInnerHTML={{ __html: css }} />}
      {d?.frame && d.frame !== "none" && (
        <div aria-hidden className="pa-frame" data-frame={d.frame}>
          {d.frame === "tape" && (
            <>
              <span className="pa-tape pa-tape-tl" />
              <span className="pa-tape pa-tape-tr" />
              <span className="pa-tape pa-tape-bl" />
              <span className="pa-tape pa-tape-br" />
            </>
          )}
        </div>
      )}
      {d?.overlay && d.overlay !== "none" && (d.overlay !== "image" || overlayImage) && (
        <div
          aria-hidden
          className="pa-overlay"
          data-overlay={d.overlay}
          style={{
            opacity: (d.overlayStrength ?? 50) / 100,
            ...(overlayImage ? { backgroundImage: `url("${overlayImage}")` } : {}),
          }}
        />
      )}
      {intro && <PageIntro key={`${intro}:${introText}`} kind={intro} text={introText} preview={preview} />}
    </>
  );
}
