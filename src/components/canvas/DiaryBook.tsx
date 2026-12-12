"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { DiaryFlip } from "@/lib/layout/types";
import { DIARY_WIDTH } from "@/lib/layout/diary";

/** 옆 ‹ › 버튼 한 개가 차지하는 폭(버튼 + 간격). */
const SIDE_NAV = 52;
/** 이보다 좁으면 ‹ › 버튼을 책 아래로 내린다. */
const SIDE_NAV_MIN_WIDTH = 760;

const navButton =
  "pa-diary-nav flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-lg transition-opacity disabled:opacity-25";

/**
 * 방문자 화면의 펼친 다이어리. 장(탭) 하나를 1040px 폭 책 위에 그리고, 화면이 좁으면 책 전체를 비율대로 줄인다.
 * ◀ ▶·키보드 화살표·책갈피 탭으로 넘기고, 넘길 때 효과(책장 넘김·밀기·서서히)를 준다. "동작 줄이기"면 효과 없음.
 */
export function DiaryBook({
  spreads,
  activeId,
  onSelect,
  height,
  flip,
  indexTabs,
  renderSpread,
}: {
  spreads: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
  height: number;
  flip: DiaryFlip;
  indexTabs: boolean;
  renderSpread: (id: string, index: number) => ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(DIARY_WIDTH + 2 * SIDE_NAV);
  const [turn, setTurn] = useState<{ dir: 1 | -1; key: number } | null>(null);
  const index = Math.max(
    0,
    spreads.findIndex((s) => s.id === activeId),
  );

  // 책을 화면 폭에 맞춰 줄인다(안의 배치는 1040px 기준 그대로). 좁으면 ‹ › 버튼을 아래로 내려 책을 넓게 쓴다.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const sideNav = width >= SIDE_NAV_MIN_WIDTH;
  const scale = Math.min(1, (sideNav ? width - 2 * SIDE_NAV : width) / DIARY_WIDTH);

  function go(nextIndex: number) {
    if (nextIndex < 0 || nextIndex >= spreads.length || nextIndex === index) return;
    setTurn({ dir: nextIndex > index ? 1 : -1, key: Date.now() });
    onSelect(spreads[nextIndex].id);
  }

  // 키보드 ← →로 넘기기(글 입력 중에는 안 함).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable)) return;
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const navStyle = { borderColor: "var(--pa-line)", color: "var(--pa-ink-muted)", backgroundColor: "var(--pa-paper)" };
  const prevButton = (
    <button
      type="button"
      aria-label="이전 장"
      onClick={() => go(index - 1)}
      disabled={index === 0}
      className={navButton}
      style={navStyle}
    >
      ‹
    </button>
  );
  const nextButton = (
    <button
      type="button"
      aria-label="다음 장"
      onClick={() => go(index + 1)}
      disabled={index >= spreads.length - 1}
      className={navButton}
      style={navStyle}
    >
      ›
    </button>
  );

  return (
    <div className="pa-diary flex flex-col gap-3">
      {indexTabs && spreads.length > 1 && (
        <nav className="pa-diary-index no-scrollbar flex justify-end gap-1 overflow-x-auto px-14">
          {spreads.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(i)}
              aria-current={i === index ? "page" : undefined}
              className="pa-diary-index-tab shrink-0 rounded-t-md px-3 pt-1.5 pb-1 text-xs whitespace-nowrap"
              style={
                i === index
                  ? { backgroundColor: "var(--pa-accent-filled)", color: "var(--pa-button-ink, #fff)" }
                  : { backgroundColor: "var(--pa-accent-soft)", color: "var(--pa-ink-muted)" }
              }
            >
              {s.label || `${i + 1}장`}
            </button>
          ))}
        </nav>
      )}
      <div ref={boxRef} className="flex items-center justify-between">
        {sideNav && prevButton}
        <div className="min-w-0 flex-1">
          <div className="relative mx-auto" style={{ width: DIARY_WIDTH * scale, height: height * scale }}>
            <div
              className="pa-diary-stage absolute top-0 left-0 overflow-hidden"
              style={{
                width: DIARY_WIDTH,
                height,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                perspective: 2400,
              }}
            >
              <div
                key={activeId}
                className="pa-diary-content h-full"
                data-flip={turn ? flip : undefined}
                data-dir={turn?.dir}
              >
                {renderSpread(activeId, index)}
              </div>
              {turn && flip === "turn" && (
                <div
                  key={turn.key}
                  aria-hidden
                  className="pa-diary-turn"
                  data-dir={turn.dir}
                  onAnimationEnd={() => setTurn(null)}
                />
              )}
            </div>
          </div>
        </div>
        {sideNav && nextButton}
      </div>
      {spreads.length > 1 && (
        <div className="flex items-center justify-center gap-4">
          {!sideNav && prevButton}
          <span className="pa-diary-counter text-xs" style={{ color: "var(--pa-ink-faint)" }}>
            {index + 1} / {spreads.length}
          </span>
          {!sideNav && nextButton}
        </div>
      )}
    </div>
  );
}
