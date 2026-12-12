import type { WidgetRenderProps } from "@/lib/widgets/types";
import { Linkable, WidgetPlaceholder, type LinkConfig } from "./shared";
import { CoverImg, type ImageDisplayConfig } from "./image-display";

export interface CoverImageConfig extends ImageDisplayConfig, LinkConfig {
  /** 둘 다 비우면 이 위젯이 놓인 페이지(페어 또는 글)의 커버를 따른다. */
  pairId?: string;
  postId?: string;
}

function resolveCoverPath(config: CoverImageConfig, data: WidgetRenderProps<CoverImageConfig>["data"]): string | null {
  if (config.postId) return data.posts.find((p) => p.id === config.postId)?.coverPath ?? null;
  if (config.pairId) return data.pairs.find((p) => p.id === config.pairId)?.coverPath ?? null;
  if (data.currentPostId) return data.posts.find((p) => p.id === data.currentPostId)?.coverPath ?? null;
  if (data.currentPairId) return data.pairs.find((p) => p.id === data.currentPairId)?.coverPath ?? null;
  return null;
}

export function CoverImageRender({ config, data }: WidgetRenderProps<CoverImageConfig>) {
  const coverPath = resolveCoverPath(config, data);
  if (!coverPath || config.imageHidden) {
    // 방문자에게는 빈 자리를 그냥 안 보여준다 — 커버가 없는 페어·글이 흔해서, 없다고 매번
    // 안내 상자를 보여주면 오히려 안 꾸민 것처럼 보인다. 관리자에게만 안내한다.
    if (!data.admin || config.imageHidden) return null;
    return <WidgetPlaceholder text="노션 페이지 커버가 없어요" />;
  }

  return (
    <Linkable config={config} className="h-full w-full">
      <CoverImg
        path={coverPath}
        config={config}
        className="h-full w-full"
        style={{ borderRadius: "var(--pa-radius)", boxShadow: "var(--pa-shadow)" }}
      />
    </Linkable>
  );
}
