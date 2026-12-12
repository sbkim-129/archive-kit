import type { CSSProperties, ReactNode } from "react";
import type { DesktopSetting } from "@/lib/layout/types";
import { DESKTOP_TITLEBAR, desktopCells, desktopHeight } from "@/lib/layout/desktop";

/**
 * 한 화면 바탕화면의 판 — 테두리(창·모니터)·제목 줄·독 배경과 아이콘 칸 자리. 방문자 화면과 편집 화면이 같이 쓰고,
 * 칸 안에 무엇을 그릴지는 renderSlot이 정한다(null이면 빈 칸). 자유 배치 판 안에 깔려서 위젯이 그 위에 올라간다.
 */
export function DesktopBoard({
  setting,
  title,
  renderSlot,
}: {
  setting: DesktopSetting;
  /** 창 테두리 제목 줄 글. */
  title: string;
  renderSlot: (slotId: string, label: string) => ReactNode;
}) {
  const height = desktopHeight(setting.aspect);
  const cells = desktopCells(setting);
  const frameStyle: CSSProperties =
    setting.frame === "window"
      ? {
          backgroundColor: "var(--pa-card, var(--pa-paper))",
          border: "var(--pa-border-width) solid var(--pa-line)",
          borderRadius: 12,
          boxShadow: "0 20px 50px rgba(0,0,0,0.16), 0 2px 6px rgba(0,0,0,0.06)",
        }
      : setting.frame === "monitor"
        ? {
            backgroundColor: "var(--pa-bg)",
            backgroundImage: "var(--pa-texture-image)",
            backgroundSize: "var(--pa-texture-size)",
            border: "14px solid #1f1f22",
            borderRadius: 18,
            boxShadow: "0 24px 60px rgba(0,0,0,0.25)",
          }
        : {};

  // 독 배경(유리 막대): 칸들을 감싸는 둥근 띠.
  const dock =
    setting.dock === "bottom" && cells.length > 0
      ? {
          left: cells[0].left - 12,
          top: cells[0].top - 10,
          width: cells[cells.length - 1].left + cells[cells.length - 1].width - cells[0].left + 24,
          height: cells[0].height + 20,
        }
      : null;

  return (
    <div
      className="pa-desktop-board relative w-full overflow-hidden"
      data-frame={setting.frame}
      data-dock={setting.dock}
      style={{ height, ...frameStyle }}
    >
      {setting.frame === "window" && (
        <div
          className="pa-desktop-titlebar absolute top-0 right-0 left-0 flex items-center justify-center"
          style={{
            height: DESKTOP_TITLEBAR,
            backgroundColor: "color-mix(in srgb, var(--pa-paper) 88%, var(--pa-ink))",
            borderBottom: "1px solid var(--pa-line)",
          }}
        >
          <span className="absolute left-3 flex gap-1.5" aria-hidden>
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "#ff5f57" }} />
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "#febc2e" }} />
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "#28c840" }} />
          </span>
          <span
            className="truncate px-20 text-xs"
            style={{ color: "var(--pa-ink-muted)", fontFamily: "var(--font-ui)" }}
          >
            {title}
          </span>
        </div>
      )}
      {dock && (
        <div
          aria-hidden
          className="pa-desktop-dock absolute"
          style={{
            ...dock,
            borderRadius: 22,
            backgroundColor: "color-mix(in srgb, var(--pa-paper) 55%, transparent)",
            border: "1px solid color-mix(in srgb, var(--pa-line) 80%, transparent)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
          }}
        />
      )}
      {cells.map((cell) => {
        const content = renderSlot(cell.id, cell.label);
        if (content === null || content === undefined) return null;
        return (
          <div
            key={cell.id}
            className="pa-desktop-cell absolute flex flex-col"
            data-slot={cell.id}
            style={{ left: cell.left, top: cell.top, width: cell.width, height: cell.height }}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}
