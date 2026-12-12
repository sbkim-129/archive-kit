import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetLabel, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { CoverImg, type WidgetImageConfig } from "./image-display";

export interface CalendarConfig extends WidgetImageConfig, WidgetChromeConfig {
  /** 비우면 전체 페어의 글 날짜를 본다. */
  pairId: string;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function CalendarRender({ config, data }: WidgetRenderProps<CalendarConfig>) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const posts = config.pairId ? data.posts.filter((p) => p.pairId === config.pairId) : data.posts;
  const markedDays = new Set(
    posts
      .map((p) => (p.date ? new Date(p.date) : null))
      .filter((d): d is Date => d !== null && !Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month)
      .map((d) => d.getDate()),
  );

  const firstWeekday = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  return (
    <div
      className={widgetCardClassName("flex h-full w-full flex-col gap-2 overflow-hidden border px-4 py-3", config)}
      style={widgetCardStyle(config)}
    >
      <CoverImg path={config.imagePath ?? null} config={config} className="h-14 w-full shrink-0 rounded-sm" />
      <WidgetLabel config={config}>
        {year}.{String(month + 1).padStart(2, "0")}
      </WidgetLabel>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px]" style={{ color: "var(--pa-ink-faint)" }}>
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => (
          <span
            key={i}
            className="flex h-5 items-center justify-center rounded-sm text-[10px]"
            style={{
              backgroundColor: day && markedDays.has(day) ? "var(--pa-accent-soft)" : "transparent",
              color: day && markedDays.has(day) ? "var(--pa-accent)" : "var(--pa-ink-muted)",
            }}
          >
            {day ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}
