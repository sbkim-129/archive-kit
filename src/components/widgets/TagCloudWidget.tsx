"use client";

import { useMemo, useState } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { CoverImg, type WidgetImageConfig } from "./image-display";

export interface TagCloudConfig extends WidgetImageConfig, WidgetChromeConfig {
  /** 비우면 이 위젯이 놓인 페어 페이지의 페어(있으면), 아니면 전체 페어 중에서 태그를 모은다. */
  pairId?: string;
  /** 태그를 눌렀을 때 보여줄 글 개수. 비우면 6개. */
  limit?: number;
}

export function TagCloudRender({ config, data }: WidgetRenderProps<TagCloudConfig>) {
  const scopedPairId = config.pairId || data.currentPairId;
  const posts = useMemo(
    () => (scopedPairId ? data.posts.filter((p) => p.pairId === scopedPairId) : data.posts),
    [data.posts, scopedPairId],
  );
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [posts]);

  if (tagCounts.length === 0) {
    if (!data.admin) return null;
    return <WidgetPlaceholder text="태그가 붙은 글이 없어요" />;
  }

  const limit = config.limit ?? 6;
  const filtered = activeTag ? posts.filter((p) => p.tags.includes(activeTag)).slice(0, limit) : [];

  return (
    <div
      className={widgetCardClassName(
        "no-scrollbar flex h-full w-full flex-col gap-3 overflow-y-auto border px-4 py-3.5",
        config,
      )}
      style={widgetCardStyle(config)}
    >
      <CoverImg path={config.imagePath ?? null} config={config} className="h-14 w-full shrink-0 rounded-sm" />
      <div className="flex flex-wrap gap-1.5">
        {tagCounts.map(([tag, count]) => {
          const active = activeTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(active ? null : tag)}
              className="h-7 rounded-full border px-3 text-xs"
              style={
                active
                  ? { borderColor: "var(--pa-accent)", backgroundColor: "var(--pa-accent-soft)", color: "var(--pa-accent)" }
                  : { borderColor: "var(--pa-line)", color: "var(--pa-ink-muted)" }
              }
            >
              {tag} <span style={{ opacity: 0.6 }}>{count}</span>
            </button>
          );
        })}
      </div>

      {activeTag && (
        <div className="flex flex-col">
          {filtered.length === 0 && (
            <p className="py-4 text-center text-xs" style={{ color: "var(--pa-ink-faint)" }}>
              보여줄 글이 없어요.
            </p>
          )}
          {filtered.map((post) => (
            <a
              key={post.id}
              href={`/posts/${post.id}`}
              className="flex items-baseline gap-3 border-t py-2.5 no-underline"
              style={{ borderColor: "var(--pa-line)", color: "var(--pa-ink)" }}
            >
              <span className="flex-grow truncate text-[13px]">{post.title || "(제목 없음)"}</span>
              <span className="shrink-0 text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
                {post.date ?? ""}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
