import type { NotionBlockNode } from "@/lib/notion/queries";
import type { StoredBlock } from "@/lib/notion/types";
import { copyNotionFile, SourceUnavailableError } from "./copy-image";
import { rewriteHtmlAssets } from "./rewrite-html";
import { fetchLinkPreview, type LinkPreview } from "./link-preview";
import { reuseOrProduce, type AssetManifest } from "./asset-manifest";

interface NotionImagePayload {
  type: "external" | "file";
  external?: { url: string };
  file?: { url: string };
  caption: unknown;
}

interface NotionCodePayload {
  rich_text: { plain_text: string }[];
  language: string;
  caption: unknown;
}

interface NotionBookmarkPayload {
  url: string;
  caption: unknown;
}

export interface NormalizeCounters {
  imagesCopied: number;
  /**
   * 원본이 안 열려서 못 옮긴 바깥 링크 사진(사람이 읽는 문장). 그 사진만 빼고 글은 저장한다 — 예전엔 사진 하나 때문에
   * 동기화 전체가 멈추고 다음 번에도 같은 곳에서 또 멈췄다.
   */
  failedImages?: string[];
  /** 이미 복사한 사진 목록(있으면 같은 사진을 다시 복사하지 않는다 — lib/sync/asset-manifest.ts). */
  assets?: AssetManifest;
}

/** 노션 블록 트리를 그대로 저장 가능한 형태로 바꾼다. 이미지·HTML의 외부 리소스는 사진 저장소(Supabase)로 복사한다. */
export async function normalizeBlocks(
  postId: string,
  nodes: NotionBlockNode[],
  counters: NormalizeCounters,
): Promise<StoredBlock[]> {
  const result: StoredBlock[] = [];

  for (const node of nodes) {
    const children = await normalizeBlocks(postId, node.children, counters);
    const raw = (node as unknown as Record<string, unknown>)[node.type];

    let content: unknown = raw;

    if (node.type === "image" && raw) {
      const image = raw as NotionImagePayload;
      const sourceUrl = image.external?.url ?? image.file?.url;
      if (sourceUrl) {
        try {
          const { value, reused } = await reuseOrProduce(counters.assets, node.id, sourceUrl, () =>
            copyNotionFile(postId, node.id, sourceUrl),
          );
          const { blobPath, contentType } = value;
          if (!reused) counters.imagesCopied += 1;
          content = { blobPath, contentType, caption: image.caption };
        } catch (error) {
          // 바깥 링크 사진(image.external)의 원본이 안 열릴 때만 그 사진을 빼고 계속한다. 노션에 올린 사진(image.file)이나
          // 사진 저장소 문제는 잠깐일 수 있으니 그대로 던져서, 이 글을 다음 동기화에서 다시 하게 한다.
          if (!(error instanceof SourceUnavailableError) || image.type !== "external") throw error;
          (counters.failedImages ??= []).push(error.message);
          // 사진 저장소에는 없지만, 방문자 브라우저에서는 열릴 수도 있어서(퍼가기 막힌 사이트 등) 원본 주소를 남겨 둔다.
          content = { blobPath: null, contentType: null, externalUrl: sourceUrl, caption: image.caption };
        }
      }
    } else if (node.type === "code" && raw) {
      const code = raw as NotionCodePayload;
      if (code.language === "html") {
        const html = code.rich_text.map((t) => t.plain_text).join("");
        const { html: rewritten, copied } = await rewriteHtmlAssets(postId, html);
        counters.imagesCopied += copied;
        content = { language: "html", html: rewritten, caption: code.caption };
      }
    } else if (node.type === "bookmark" && raw) {
      const bookmark = raw as NotionBookmarkPayload;
      // 트위터(X)처럼 아이프레임 자체를 막는 사이트가 있어서, 실제로 페이지를 담는 대신
      // 카드형 미리보기(제목·설명·이미지)를 만들려고 동기화 때 og 메타데이터를 읽어온다.
      const { value: preview, reused } = await reuseOrProduce<LinkPreview>(counters.assets, `${node.id}:bookmark`, bookmark.url, () =>
        fetchLinkPreview(bookmark.url, postId, node.id),
      );
      if (preview.imageBlobPath && !reused) counters.imagesCopied += 1;
      content = { url: bookmark.url, caption: bookmark.caption, ...preview };
    }

    result.push({
      id: node.id,
      type: node.type,
      removed: false,
      content,
      children,
    });
  }

  return result;
}
