"use client";

import type { CSSProperties } from "react";
import type { PageTabStyle } from "@/lib/layout/types";

/**
 * 홈·페어 페이지의 탭 줄. 색·모서리·테두리·그림자는 전부 테마 변수(--pa-*)를 따라서
 * 어느 테마에서도 그 테마답게 보인다. 모양(밑줄·알약·상자)은 resolveTabStyle로 미리 정해서 넘긴다.
 */
export function PageTabBar({
  tabs,
  activeId,
  onSelect,
  variant,
  align = "left",
}: {
  tabs: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
  variant: Exclude<PageTabStyle, "auto">;
  align?: "left" | "center";
}) {
  const justify = align === "center" ? "justify-center" : "justify-start";

  if (variant === "underline") {
    return (
      <nav
        role="tablist"
        className={`pa-tabs no-scrollbar flex gap-6 overflow-x-auto border-b ${justify}`}
        data-style="underline"
        style={{ borderColor: "var(--pa-line)", fontFamily: "var(--font-heading)" }}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(tab.id)}
              className="pa-tab -mb-px shrink-0 whitespace-nowrap border-b-2 px-1 pb-2.5 pt-1 text-[15px] transition-colors"
              style={{
                borderColor: active ? "var(--pa-accent)" : "transparent",
                color: active ? "var(--pa-ink)" : "var(--pa-ink-faint)",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    );
  }

  // 알약·상자: 탭 묶음을 위젯 카드처럼 감싸고, 고른 탭은 버튼 색으로 채운다.
  const pill = variant === "pill";
  const groupStyle: CSSProperties = pill
    ? {
        backgroundColor: "var(--pa-card, var(--pa-paper))",
        borderColor: "var(--pa-line)",
        borderWidth: "var(--pa-border-width)",
        borderRadius: "calc(var(--pa-radius) + 4px)",
        boxShadow: "var(--pa-shadow)",
        backdropFilter: "var(--pa-blur)",
        WebkitBackdropFilter: "var(--pa-blur)",
      }
    : {};

  return (
    <div className={`no-scrollbar flex overflow-x-auto ${justify}`}>
      <nav
        role="tablist"
        className={`pa-tabs flex shrink-0 ${pill ? "gap-1 p-1" : "gap-2"}`}
        data-style={pill ? "pill" : "box"}
        style={groupStyle}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          const boxStyle: CSSProperties = pill
            ? { borderRadius: "var(--pa-radius)" }
            : {
                borderStyle: "solid",
                borderColor: "var(--pa-line)",
                borderWidth: "var(--pa-border-width)",
                borderRadius: "var(--pa-radius)",
                boxShadow: active ? "none" : "var(--pa-shadow)",
                backgroundColor: active ? undefined : "var(--pa-card, var(--pa-paper))",
              };
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(tab.id)}
              className="pa-tab shrink-0 whitespace-nowrap px-4 py-1.5 text-sm transition-colors"
              style={{
                ...boxStyle,
                fontFamily: "var(--font-heading)",
                ...(active
                  ? { backgroundColor: "var(--pa-accent-filled)", color: "var(--pa-button-ink, #fff)" }
                  : { color: "var(--pa-ink-muted)" }),
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
