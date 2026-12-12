"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/tool";

export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 1.5;
const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5];

/**
 * 편집 화면 미리보기를 통째로 확대·축소한다(저장되는 배치에는 영향 없음). 넓은 판(별자리 캔버스)이나 바탕화면·다이어리를
 * 한눈에 보며 꾸미게. 줄이면 안쪽 폭을 그만큼 넓혀서, 줄인 뒤에도 편집 화면 폭을 꽉 채운다.
 * 자유 배치 위치는 캔버스 폭을 offsetWidth로 재서(use-block-rects) 확대·축소해도 어긋나지 않는다.
 */
export function ZoomBox({ zoom, children }: { zoom: number; children: ReactNode }) {
  const railRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });

  // 쓸 수 있는 폭은 높이 0짜리 기준 막대로 잰다. 안쪽 폭을 바깥 상자(%)에 묶으면, 오른쪽 끝에서 조금 삐져나온 내용
  // (예: 오른쪽 고정 영역의 코드 위젯 그림자 여백) 때문에 바깥이 넓어지고 → 안쪽도 넓어지고 → 또 삐져나와서
  // 가로 스크롤이 끝없이 늘어난다. 기준 막대는 옆 상자가 넓어져도 스크롤 영역 폭 그대로라 그런 반복이 없다.
  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => setAvailable(rail.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => setSize({ width: el.scrollWidth, height: el.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of Array.from(el.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [zoom, available]);

  return (
    <>
      <div ref={railRef} aria-hidden />
      <div
        className="relative"
        style={{ height: size.height * zoom || undefined, minWidth: size.width ? size.width * zoom : undefined }}
      >
        <div
          ref={innerRef}
          className="absolute top-0 left-0"
          style={{
            width: available ? available / zoom : `${100 / zoom}%`,
            transform: zoom === 1 ? undefined : `scale(${zoom})`,
            transformOrigin: "0 0",
          }}
        >
          {children}
        </div>
      </div>
    </>
  );
}

/** 미리보기 위 − 100% + · 화면에 맞추기. contentWidth: 꽉 맞출 때 기준이 되는 판 전체 폭(px). */
export function ZoomControls({
  zoom,
  onZoom,
  scrollRef,
  contentWidth,
}: {
  zoom: number;
  onZoom: (zoom: number) => void;
  scrollRef: RefObject<HTMLDivElement | null>;
  contentWidth: number;
}) {
  const step = (dir: 1 | -1) => {
    const next =
      dir > 0 ? ZOOM_STEPS.find((z) => z > zoom + 0.001) : [...ZOOM_STEPS].reverse().find((z) => z < zoom - 0.001);
    if (next) onZoom(next);
  };
  function fit() {
    const box = scrollRef.current;
    if (!box) return;
    // 스크롤 영역 안쪽 여백(p-6 양쪽 48px)을 뺀 폭에 판 전체가 들어가게.
    const available = box.clientWidth - 48;
    onZoom(Math.max(ZOOM_MIN, Math.min(1, Math.floor((available / contentWidth) * 100) / 100)));
  }
  return (
    <div className="flex items-center gap-1">
      <Button pill className="min-w-8 px-2" onClick={() => step(-1)} disabled={zoom <= ZOOM_MIN} aria-label="축소">
        −
      </Button>
      <Button pill className="min-w-8 px-2 w-14 font-mono" onClick={() => onZoom(1)} title="100%로">
        {Math.round(zoom * 100)}%
      </Button>
      <Button pill className="min-w-8 px-2" onClick={() => step(1)} disabled={zoom >= ZOOM_MAX} aria-label="확대">
        +
      </Button>
      <Button pill className="min-w-8 px-2" onClick={fit} title="판 전체가 한눈에 보이게">
        화면에 맞추기
      </Button>
    </div>
  );
}

/**
 * 별자리 캔버스 편집 화면의 미니맵(작은 전체 지도). 그룹(별)과 자유 배치 위젯 자리, 지금 보이는 범위(네모)를 보여주고,
 * 누르거나 끌면 그 자리로 편집 화면을 옮긴다.
 */
export function WorldMinimap({
  scrollRef,
  worldWidth,
  worldHeight,
  stars,
  boxes,
  zoom,
}: {
  scrollRef: RefObject<HTMLDivElement | null>;
  worldWidth: number;
  worldHeight: number;
  /** 그룹 별 자리(판 좌표). */
  stars: { x: number; y: number; label: string }[];
  /** 자유 배치 위젯 자리(판 좌표). */
  boxes: { x: number; y: number; w: number; h: number }[];
  zoom: number;
}) {
  const W = 200;
  const H = Math.round((W * worldHeight) / worldWidth);
  const k = W / worldWidth;
  const [view, setView] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const dragging = useRef(false);

  /** 판이 스크롤 영역 안 어디에, 몇 배로 그려져 있는지. */
  function geometry() {
    const box = scrollRef.current;
    const world = box?.querySelector<HTMLElement>(".pa-constellation-world");
    if (!box || !world) return null;
    const b = box.getBoundingClientRect();
    const r = world.getBoundingClientRect();
    const scale = r.width / worldWidth;
    return { box, scale, left: r.left - b.left + box.scrollLeft, top: r.top - b.top + box.scrollTop };
  }

  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    function update() {
      const g = geometry();
      if (!g) return setView(null);
      setView({
        x: (g.box.scrollLeft - g.left) / g.scale,
        y: (g.box.scrollTop - g.top) / g.scale,
        w: g.box.clientWidth / g.scale,
        h: g.box.clientHeight / g.scale,
      });
    }
    update();
    box.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const timer = window.setTimeout(update, 100);
    return () => {
      box.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.clearTimeout(timer);
    };
    // geometry는 매번 DOM을 새로 재므로 의존성에 넣지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollRef, worldWidth, worldHeight, zoom]);

  function goTo(e: React.PointerEvent<HTMLDivElement>) {
    const g = geometry();
    if (!g) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const wx = (e.clientX - rect.left) / k;
    const wy = (e.clientY - rect.top) / k;
    g.box.scrollTo({
      left: g.left + wx * g.scale - g.box.clientWidth / 2,
      top: g.top + wy * g.scale - g.box.clientHeight / 2,
    });
  }

  return (
    <div
      className="pointer-events-auto absolute right-4 bottom-4 z-30 overflow-hidden rounded-lg border border-[var(--tool-hairline)] shadow-lg"
      style={{ width: W, height: H, backgroundColor: "rgba(7,10,28,0.85)", cursor: "crosshair", touchAction: "none" }}
      title="누르거나 끌어서 그 자리로 이동"
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        goTo(e);
      }}
      onPointerMove={(e) => dragging.current && goTo(e)}
      onPointerUp={() => (dragging.current = false)}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <svg width={W} height={H} className="pointer-events-none absolute inset-0">
        {boxes.map((b, i) => (
          <rect
            key={i}
            x={b.x * k}
            y={b.y * k}
            width={Math.max(2, b.w * k)}
            height={Math.max(2, b.h * k)}
            fill="rgba(170,180,255,0.35)"
          />
        ))}
        {stars.map((s, i) => (
          <g key={i}>
            <circle cx={s.x * k} cy={s.y * k} r={3} fill="#fff6c8" />
            <text x={s.x * k + 5} y={s.y * k + 3} fontSize={8} fill="rgba(255,255,255,0.8)">
              {s.label}
            </text>
          </g>
        ))}
        {view && (
          <rect
            x={view.x * k}
            y={view.y * k}
            width={view.w * k}
            height={view.h * k}
            fill="rgba(94,106,210,0.15)"
            stroke="#8b96ff"
            strokeWidth={1.5}
          />
        )}
      </svg>
    </div>
  );
}
