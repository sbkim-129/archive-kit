import type { IndexDocument } from "@/lib/notion/types";
import type { LayoutScope } from "./types";

export interface ThemeSource {
  scope: LayoutScope;
  targetId: string;
  label: string;
}

/**
 * "다른 페이지에서 테마 불러오기" 드롭다운에 보여줄 목록. 지금 편집 중인 페이지 자신은 뺀다.
 */
export function buildThemeSources(index: IndexDocument | null, exclude: { scope: LayoutScope; targetId: string }): ThemeSource[] {
  const sources: ThemeSource[] = [];

  if (!(exclude.scope === "home")) {
    sources.push({ scope: "home", targetId: "", label: "홈" });
  }

  for (const pair of Object.values(index?.pairs ?? {})) {
    if (exclude.scope === "pair" && exclude.targetId === pair.id) continue;
    sources.push({ scope: "pair", targetId: pair.id, label: `페어 · ${pair.name}` });
  }

  for (const post of Object.values(index?.posts ?? {})) {
    if (exclude.scope === "post" && exclude.targetId === post.id) continue;
    sources.push({ scope: "post", targetId: post.id, label: `글 · ${post.title || "(제목 없음)"}` });
  }

  return sources;
}
