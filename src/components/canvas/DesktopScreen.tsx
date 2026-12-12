"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DESKTOP_MAX_SCALE, DESKTOP_WIDTH } from "@/lib/layout/desktop";

/** 판 아래로 남길 여백(본문 아래 여백 포함) — 이만큼 남겨서 페이지가 스크롤되지 않게 한다. */
const BOTTOM_ROOM = 72;

/**
 * 방문자 화면의 한 화면 바탕화면. 폭 1040 기준으로 그린 판을 지금 화면(남은 폭·높이)에 딱 맞게 통째로 키우고 줄인다
 * — 화면이 크면 같이 커지고(최대 1.6배), 작으면 줄어든다. 판 밖으로 나간 자유 배치는 잘린다.
 */
export function DesktopScreen({ height, children }: { height: number; children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    function fit() {
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const availableHeight = Math.max(240, window.innerHeight - top - BOTTOM_ROOM);
      setScale(Math.min(DESKTOP_MAX_SCALE, el.clientWidth / DESKTOP_WIDTH, availableHeight / height));
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [height]);

  return (
    <div ref={boxRef} className="pa-desktop w-full">
      <div className="relative mx-auto" style={{ width: DESKTOP_WIDTH * scale, height: height * scale }}>
        <div
          className="pa-desktop-stage absolute top-0 left-0 overflow-hidden"
          style={{ width: DESKTOP_WIDTH, height, transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
