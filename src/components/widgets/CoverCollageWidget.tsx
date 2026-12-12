import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { pairHref } from "@/lib/pairs/slug";
import { fileUrl } from "@/config/paths";

export type CollageSource = "pairs" | "posts";

type CollageLayout = "grid" | "scroll";

export interface CoverCollageConfig extends WidgetChromeConfig {
  source?: CollageSource;
  /** source가 posts일 때만 쓴다. 비우면 이 위젯이 놓인 페어(있으면), 아니면 전체. */
  pairId?: string;
  /** 보여줄 개수. 비우면 9개. */
  limit?: number;
  /** grid(기본): 칸을 채우고 줄바꿈. scroll: 가로로 한 줄 스크롤. */
  layout?: CollageLayout;
}

interface Tile {
  id: string;
  href: string;
  coverPath: string;
  alt: string;
}

export function CoverCollageRender({ config, data }: WidgetRenderProps<CoverCollageConfig>) {
  const source = config.source ?? "pairs";
  const limit = config.limit ?? 9;

  let tiles: Tile[];
  if (source === "pairs") {
    tiles = data.pairs
      .filter((p) => p.coverPath)
      .slice(0, limit)
      .map((p) => ({ id: p.id, href: pairHref(p), coverPath: p.coverPath as string, alt: p.name }));
  } else {
    const scopedPairId = config.pairId || data.currentPairId;
    const posts = scopedPairId ? data.posts.filter((p) => p.pairId === scopedPairId) : data.posts;
    tiles = posts
      .filter((p) => p.coverPath)
      .slice(0, limit)
      .map((p) => ({ id: p.id, href: `/posts/${p.id}`, coverPath: p.coverPath as string, alt: p.title }));
  }

  if (tiles.length === 0) {
    if (!data.admin) return null;
    return <WidgetPlaceholder text="커버 이미지가 있는 항목이 없어요" />;
  }

  const isScroll = (config.layout ?? "grid") === "scroll";

  return (
    <div
      className={widgetCardClassName(
        isScroll
          ? "no-scrollbar flex h-full w-full gap-1 overflow-x-auto overflow-y-hidden border p-1"
          : "grid h-full w-full grid-cols-3 gap-1 overflow-hidden border p-1",
        config,
      )}
      style={widgetCardStyle(config)}
    >
      {tiles.map((tile) => (
        <a
          key={tile.id}
          href={tile.href}
          className={`block aspect-square overflow-hidden ${isScroll ? "h-full shrink-0" : ""}`}
          style={{ borderRadius: "calc(var(--pa-radius) / 2)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fileUrl(tile.coverPath)} alt={tile.alt} className="h-full w-full object-cover" />
        </a>
      ))}
    </div>
  );
}
