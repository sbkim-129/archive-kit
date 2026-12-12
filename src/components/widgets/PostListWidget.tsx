"use client";

import { useMemo } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { applyViewPreset, type ViewPresetFilter } from "@/lib/widgets/view-preset";
import { VIEW_TEMPLATE_MAP, type ViewTemplateId } from "./view-templates";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { KindTabList } from "./KindTabList";

/**
 * 글 목록 위젯 — 최근 기록·페어 글 목록·기본 뷰·꾸미기 뷰·(글에서 자동으로 채우는) 폴라로이드·필름·영수증을
 * 하나로 합친 것. "어떤 글"(이 페이지의 페어 / 모든 페어 / 특정 페어 + 체크박스로 고르기)과
 * "모양"(종류 탭 목록 + 모든 보기 모양)을 한곳에서 정한다. 예전 위젯으로 저장된 것은 읽을 때 이 위젯으로 바뀐다(lib/widgets/legacy.ts).
 */

/** "종류 탭 목록"은 방문자가 위쪽 탭으로 종류를 걸러 보는 목록(페어 글 목록의 기본 모양). */
export type PostListTemplate = "kindTabs" | ViewTemplateId;

export interface PostListConfig extends WidgetChromeConfig {
  /** "": 이 페이지의 페어(페어 페이지가 아니면 모든 글) / "all": 모든 페어 / 그 밖: 그 페어 id. */
  pairScope?: string;
  filter?: ViewPresetFilter;
  /** 비우면 전부. 새 글이 자동으로 들어오는 목록에서 "최근 N개"처럼 쓴다. */
  limit?: number;
  template?: PostListTemplate;
  /** 위젯 맨 위 작은 제목(예: "최근 기록"). 비우면 제목 줄 없음. */
  title?: string;
  imageFit?: "cover" | "contain";
  listDensity?: "compact" | "comfortable";
  galleryLayout?: "grid" | "scroll";
}

/** 이 위젯이 다루는 페어. 없으면(null) 모든 페어의 글. */
export function scopedPairId(config: PostListConfig, currentPairId: string | undefined): string | null {
  const scope = config.pairScope ?? "";
  if (scope === "all") return null;
  if (scope) return scope;
  return currentPairId ?? null;
}

export function PostListRender({ config, data }: WidgetRenderProps<PostListConfig>) {
  const pairId = scopedPairId(config, data.currentPairId);
  const templateId = config.template ?? "kindTabs";

  const posts = useMemo(() => {
    const scoped = pairId ? data.posts.filter((p) => p.pairId === pairId) : data.posts;
    const sorted = applyViewPreset(scoped, { sortOrder: "desc", ...config.filter });
    return config.limit ? sorted.slice(0, config.limit) : sorted;
  }, [data.posts, config.filter, config.limit, pairId]);

  const title = config.title?.trim();
  const body =
    templateId === "kindTabs" ? (
      <KindTabList posts={posts} />
    ) : posts.length === 0 ? (
      <WidgetPlaceholder text="보여줄 글이 없어요" />
    ) : (
      (() => {
        const template = VIEW_TEMPLATE_MAP[templateId] ?? VIEW_TEMPLATE_MAP.list;
        return (
          <template.Component
            posts={posts}
            imageFit={config.imageFit}
            listDensity={config.listDensity}
            galleryLayout={config.galleryLayout}
          />
        );
      })()
    );

  return (
    <div
      className={widgetCardClassName(
        "no-scrollbar flex h-full w-full flex-col gap-4 overflow-y-auto px-4 py-3.5",
        config,
      )}
      style={widgetCardStyle(config)}
    >
      {title && !config.hideLabel && (
        <div className="border-b pb-3 text-sm" style={{ borderColor: "var(--pa-line)" }}>
          {title}
        </div>
      )}
      {body}
    </div>
  );
}
