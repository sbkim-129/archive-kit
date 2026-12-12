"use client";

import type { WidgetRenderProps } from "@/lib/widgets/types";
import { applyViewPreset, type ViewPresetFilter } from "@/lib/widgets/view-preset";
import { HorizontalTimeline, VIEW_TEMPLATE_MAP, fmtDate, titleText } from "./view-templates";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { entryImageSrc } from "./image-display";

export type TimelineOrientation = "vertical" | "horizontal";
export type TimelineMode = "preset" | "manual";

export interface TimelineManualEntry {
  id: string;
  title: string;
  /** 비워도 된다. 형식은 자유(예: "2024.01" 처럼 적어도 됨). */
  date?: string;
  imagePath?: string;
  /** 파일 대신 링크로 붙인 경우. imagePath와 동시에 쓰지 않는다. */
  imageUrl?: string;
}

export interface TimelineConfig extends WidgetChromeConfig {
  /** 비우면 세로. */
  orientation?: TimelineOrientation;
  /** 비우면 글에서 자동으로 고른다("preset"). "manual"이면 손으로 적은 항목만 쓴다. */
  mode?: TimelineMode;
  /** mode가 "preset"일 때만 쓴다. */
  filter?: ViewPresetFilter;
  /** mode가 "manual"일 때만 쓴다. */
  entries?: TimelineManualEntry[];
  /** 가로일 때 한 칸의 최소 너비(px). 넘치면 가로로 스크롤된다. 비우면 140. */
  itemWidth?: number;
}

function EntryDot({ active }: { active: boolean }) {
  return (
    <span
      className="h-[9px] w-[9px] shrink-0 rounded-full"
      style={{ backgroundColor: active ? "var(--pa-accent)" : "var(--pa-line)" }}
    />
  );
}

function ManualVertical({ entries }: { entries: TimelineManualEntry[] }) {
  if (entries.length === 0) return <WidgetPlaceholder text="항목을 추가하세요" />;
  return (
    <div className="flex flex-col gap-4 overflow-hidden">
      {entries.map((entry, i) => (
        <div key={entry.id} className="flex items-start gap-3.5">
          <span className="mt-1.5">
            <EntryDot active={i === 0} />
          </span>
          {entryImageSrc(entry) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={entryImageSrc(entry)!} alt="" className="h-9 w-9 shrink-0 rounded-sm object-cover" />
          )}
          <span className="flex-grow">
            <span className="block text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
              {entry.date ?? ""}
            </span>
            <span className="mt-1 block text-[13px]" style={{ color: "var(--pa-ink)" }}>
              {entry.title || "(제목 없음)"}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

function ManualHorizontal({ entries, itemWidth }: { entries: TimelineManualEntry[]; itemWidth?: number }) {
  if (entries.length === 0) return <WidgetPlaceholder text="항목을 추가하세요" />;
  return (
    <HorizontalTimeline
      itemWidth={itemWidth}
      entries={entries.map((entry) => ({
        key: entry.id,
        date: entry.date ?? "",
        title: entry.title || "(제목 없음)",
        imageSrc: entryImageSrc(entry),
      }))}
    />
  );
}

export function TimelineRender({ config, data }: WidgetRenderProps<TimelineConfig>) {
  const orientation = config.orientation ?? "vertical";
  const mode = config.mode ?? "preset";

  let content: React.ReactNode;
  if (mode === "manual") {
    const entries = config.entries ?? [];
    content =
      orientation === "horizontal" ? (
        <ManualHorizontal entries={entries} itemWidth={config.itemWidth} />
      ) : (
        <ManualVertical entries={entries} />
      );
  } else {
    const filter: ViewPresetFilter = config.filter ?? { sortOrder: "asc" };
    const posts = applyViewPreset(data.posts, filter);
    if (orientation === "horizontal") {
      content =
        posts.length === 0 ? (
          <WidgetPlaceholder text="보여줄 글이 없어요" />
        ) : (
          <HorizontalTimeline
            itemWidth={config.itemWidth}
            entries={posts.map((post) => ({
              key: post.id,
              href: `/posts/${post.id}`,
              date: fmtDate(post.date),
              title: titleText(post),
            }))}
          />
        );
    } else {
      content = <VIEW_TEMPLATE_MAP.timelineVertical.Component posts={posts} />;
    }
  }

  return (
    <div
      className={widgetCardClassName("no-scrollbar h-full w-full overflow-auto border p-3.5", config)}
      style={widgetCardStyle(config)}
    >
      {content}
    </div>
  );
}
