import type { SyncedPostSummary } from "@/lib/notion/types";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { CoverImg, type ImageDisplayConfig } from "./image-display";
import { EditableText } from "./EditableText";
import { titleText } from "./view-templates";

export interface MemoryPostConfig extends ImageDisplayConfig, WidgetChromeConfig {
  /** 비우면 이 위젯이 놓인 페어 페이지의 페어(있으면), 아니면 전체 페어 중에서 고른다. */
  pairId?: string;
  /** 비우면 "오늘의 기록" */
  label?: string;
  /** 라벨 글자 크기(px). 비우면 11px. */
  labelFontSize?: number;
}

export const MEMORY_POST_DEFAULT_LABEL_SIZE = 11;

/** 새로 만드는 위젯이라 기존 위젯 호환을 신경 쓸 필요가 없다 — 커버가 있으면 바로 보여준다. */
export const COVER_DEFAULT_HIDDEN = false;

/**
 * 그날그날 바뀌는 "오늘의 기록" 하나를 정해서 보여준다. Math.random()을 쓰면 서버에서 그린 값과
 * 브라우저에서 그린 값이 달라져 화면이 깜빡이므로(hydration mismatch), 날짜로 정해지는 값을 쓴다 —
 * 같은 날엔 서버·브라우저 어디서 그려도 같은 글이 나온다.
 */
function pickOfTheDay<T>(items: T[]): T | null {
  if (items.length === 0) return null;
  const dayKey = new Date().toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < dayKey.length; i += 1) hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  return items[hash % items.length];
}

export function MemoryPostRender({ config, data, onConfigChange }: WidgetRenderProps<MemoryPostConfig>) {
  const scopedPairId = config.pairId || data.currentPairId;
  const candidates: SyncedPostSummary[] = scopedPairId
    ? data.posts.filter((p) => p.pairId === scopedPairId)
    : data.posts;
  const post = pickOfTheDay(candidates);

  if (!post) {
    if (!data.admin) return null;
    return <WidgetPlaceholder text="아직 보여줄 글이 없어요" />;
  }

  const pair = data.pairs.find((p) => p.id === post.pairId);

  return (
    <a
      href={`/posts/${post.id}`}
      className={widgetCardClassName("flex h-full w-full flex-col overflow-hidden border no-underline", config)}
      style={{ ...widgetCardStyle(config), color: "var(--pa-ink)" }}
    >
      <CoverImg path={post.coverPath} config={config} defaultHidden={COVER_DEFAULT_HIDDEN} className="h-24 w-full shrink-0" />
      <div className="flex min-w-0 flex-col gap-1.5 overflow-hidden px-4 py-3">
        {!config.hideLabel && (
          <span
            className="tracking-wide"
            style={{ color: "var(--pa-ink-faint)", fontSize: config.labelFontSize ?? MEMORY_POST_DEFAULT_LABEL_SIZE }}
          >
            <EditableText
              value={config.label ?? ""}
              placeholder="오늘의 기록"
              onCommit={onConfigChange ? (label) => onConfigChange({ label }) : undefined}
            />
          </span>
        )}
        <span className="truncate text-base">{titleText(post)}</span>
        {(pair || post.date) && (
          <span className="truncate text-xs" style={{ color: "var(--pa-ink-muted)" }}>
            {[pair?.name, post.date].filter(Boolean).join(" · ")}
          </span>
        )}
        {post.summary && (
          <span className="line-clamp-2 text-xs" style={{ color: "var(--pa-ink-faint)" }}>
            {post.summary}
          </span>
        )}
      </div>
    </a>
  );
}
