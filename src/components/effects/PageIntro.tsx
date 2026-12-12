"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import type { DecorIntro } from "@/lib/layout/types";
import { INTRO_SEEN_KEY } from "@/lib/layout/page-decor";

const HOLD_MS = 1100;
const LEAVE_MS = 800;

/**
 * 첫 화면 인트로 — 사이트에 들어오면 화면을 덮었다가 걷힌다. 방문(탭)당 한 번만, 누르면 바로 넘어간다.
 * 이미 본 방문이면 서버가 그린 덮개를 PageDecor의 짧은 스크립트가 그리기 전에 숨긴다(번쩍임 방지).
 * preview(테마 편집 미리보기)면 본 적과 상관없이 매번 보여준다.
 */
export function PageIntro({ kind, text, preview }: { kind: DecorIntro; text: string; preview: boolean }) {
  const [phase, setPhase] = useState<"show" | "leave" | "done">("show");

  // 그리기 전에 판단해야 이미 본 방문에서 덮개가 한 번 번쩍이지 않는다.
  useLayoutEffect(() => {
    if (preview) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(INTRO_SEEN_KEY) !== null;
    } catch {
      // 저장이 막힌 브라우저: 매번 보여준다.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (seen) setPhase("done");
  }, [preview]);

  useEffect(() => {
    if (phase !== "show") return;
    const timer = window.setTimeout(() => setPhase("leave"), HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "leave") return;
    // 걷히기 시작할 때 "봤음"으로 기억한다(보여주는 도중 새로고침하면 한 번 더 보인다).
    if (!preview) {
      try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch {
        // 저장이 막힌 브라우저: 매번 보여준다.
      }
    }
    const timer = window.setTimeout(() => setPhase("done"), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, preview]);

  if (phase === "done") return null;
  return (
    <div
      id="pa-intro"
      className="pa-intro"
      data-kind={kind}
      data-phase={phase}
      onClick={() => setPhase("leave")}
      role="presentation"
    >
      {kind === "curtain" ? (
        <>
          <div className="pa-intro-panel pa-intro-left" />
          <div className="pa-intro-panel pa-intro-right" />
        </>
      ) : (
        <div className="pa-intro-panel" />
      )}
      <span className="pa-intro-text">{text}</span>
    </div>
  );
}
