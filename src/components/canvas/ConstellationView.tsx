"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** 판 아래로 남길 여백(본문 아래 여백 포함) — 페이지 자체는 스크롤되지 않게. */
const BOTTOM_ROOM = 72;
const MIN_SCALE = 0.35;
const MAX_SCALE = 1.6;
/** 끌기로 판단하는 최소 이동(px). 이보다 짧으면 누르기(링크 열기 등)로 둔다. */
const DRAG_THRESHOLD = 5;

const controlButton =
  "pa-constellation-control flex h-9 w-9 items-center justify-center rounded-full border text-base shadow-sm";

/**
 * 방문자 화면의 별자리 캔버스 창. 넓은 판을 끌어서(마우스·손가락) 사방으로 둘러보고, 휠로 움직이고,
 * Ctrl+휠이나 + − 버튼으로 확대·축소한다. 처음에는 start 지점(첫 그룹 등)을 가운데에 둔다.
 * 링크·버튼·입력칸을 누를 때는 끌기를 시작하지 않아서 위젯을 평소처럼 쓸 수 있다.
 */
export function ConstellationView({
  width,
  height,
  start,
  children,
}: {
  width: number;
  height: number;
  start: { x: number; y: number };
  children: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<{ x: number; y: number; scale: number } | null>(null);
  const [boxHeight, setBoxHeight] = useState(600);
  const [grabbing, setGrabbing] = useState(false);
  const drag = useRef<{ px: number; py: number; vx: number; vy: number; moved: boolean; id: number } | null>(null);

  /**
   * 판이 창을 꽉 채우게 붙잡는다 — 판 가장자리 너머 빈 곳은 안 보이고, 판이 창보다 작아지도록 줄이면 가운데에 둔다.
   */
  const clamp = useCallback(
    (v: { x: number; y: number; scale: number }) => {
      const el = boxRef.current;
      if (!el) return v;
      const fit = (pos: number, viewport: number, size: number) =>
        size <= viewport ? (viewport - size) / 2 : Math.min(0, Math.max(viewport - size, pos));
      return {
        scale: v.scale,
        x: fit(v.x, el.clientWidth, width * v.scale),
        y: fit(v.y, el.clientHeight, height * v.scale),
      };
    },
    [width, height],
  );

  const home = useCallback(() => {
    const el = boxRef.current;
    if (!el) return;
    setView(clamp({ scale: 1, x: el.clientWidth / 2 - start.x, y: el.clientHeight / 2 - start.y }));
  }, [clamp, start.x, start.y]);

  // 창 높이: 화면에서 남은 높이만큼(페이지는 스크롤되지 않게).
  useEffect(() => {
    function fit() {
      const el = boxRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      setBoxHeight(Math.max(320, window.innerHeight - top - BOTTOM_ROOM));
    }
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // 처음 자리.
  useEffect(() => {
    // 창 크기를 재야 가운데를 정할 수 있어서 effect에서 한 번 정한다.
    if (!view) home();
  }, [view, home, boxHeight]);

  const zoomAt = useCallback(
    (factor: number, cx?: number, cy?: number) => {
      setView((v) => {
        const el = boxRef.current;
        if (!v || !el) return v;
        const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
        const px = cx ?? el.clientWidth / 2;
        const py = cy ?? el.clientHeight / 2;
        // 가리키는 점이 제자리에 있게 확대·축소한다.
        const wx = (px - v.x) / v.scale;
        const wy = (py - v.y) / v.scale;
        return clamp({ scale, x: px - wx * scale, y: py - wy * scale });
      });
    },
    [clamp],
  );

  // 휠: 움직이기 / Ctrl+휠: 확대·축소. 페이지 스크롤을 막아야 해서 passive가 아닌 리스너로 단다.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const rect = el!.getBoundingClientRect();
        zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - rect.left, e.clientY - rect.top);
      } else {
        setView((v) => (v ? clamp({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }) : v));
      }
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [clamp, zoomAt]);

  function onPointerDown(e: React.PointerEvent) {
    if (!view || e.button !== 0) return;
    if (
      (e.target as Element).closest("a, button, input, textarea, select, iframe, label, [role=tab], [contenteditable]")
    )
      return;
    drag.current = { px: e.clientX, py: e.clientY, vx: view.x, vy: view.y, moved: false, id: e.pointerId };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!d.moved) {
      d.moved = true;
      setGrabbing(true);
      boxRef.current?.setPointerCapture(e.pointerId);
    }
    setView((v) => (v ? clamp({ ...v, x: d.vx + dx, y: d.vy + dy }) : v));
  }
  function onPointerUp(e: React.PointerEvent) {
    if (drag.current?.id === e.pointerId) {
      drag.current = null;
      setGrabbing(false);
    }
  }

  const controlStyle = {
    borderColor: "var(--pa-line)",
    color: "var(--pa-ink-muted)",
    backgroundColor: "var(--pa-paper)",
  };

  return (
    <div
      ref={boxRef}
      className="pa-constellation relative w-full touch-none overflow-hidden select-none"
      style={{ height: boxHeight, borderRadius: "var(--pa-radius)", cursor: grabbing ? "grabbing" : "grab" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div
        className="pa-constellation-stage absolute top-0 left-0"
        style={{
          width,
          height,
          transformOrigin: "0 0",
          transform: view ? `translate(${view.x}px, ${view.y}px) scale(${view.scale})` : undefined,
          visibility: view ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
      <div className="absolute right-3 bottom-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          aria-label="확대"
          onClick={() => zoomAt(1.2)}
          className={controlButton}
          style={controlStyle}
        >
          +
        </button>
        <button
          type="button"
          aria-label="축소"
          onClick={() => zoomAt(1 / 1.2)}
          className={controlButton}
          style={controlStyle}
        >
          −
        </button>
        <button type="button" aria-label="처음 자리로" onClick={home} className={controlButton} style={controlStyle}>
          ⌂
        </button>
      </div>
      <span
        className="pa-constellation-hint pointer-events-none absolute bottom-3 left-3 rounded-full px-3 py-1 text-[11px]"
        style={{
          backgroundColor: "color-mix(in srgb, var(--pa-paper) 80%, transparent)",
          color: "var(--pa-ink-muted)",
        }}
      >
        끌어서 둘러보기 · Ctrl+휠 확대
      </span>
    </div>
  );
}
