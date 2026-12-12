import type { WidgetRenderProps } from "@/lib/widgets/types";
import { extractYouTubeId } from "@/lib/widgets/youtube";
import { WidgetPlaceholder } from "./shared";

export interface YouTubeEmbedConfig {
  url: string;
}

export function YouTubeEmbedRender({ config, data }: WidgetRenderProps<YouTubeEmbedConfig>) {
  const id = extractYouTubeId(config.url ?? "");
  if (!id) {
    if (!data.admin) return null;
    return <WidgetPlaceholder text="유튜브 주소를 입력하세요" />;
  }
  return (
    <iframe
      src={`https://www.youtube.com/embed/${id}`}
      title="유튜브 영상"
      className="h-full w-full"
      style={{ border: "none", borderRadius: "var(--pa-radius)" }}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
}
