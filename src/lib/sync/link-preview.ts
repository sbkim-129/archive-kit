import { copyLinkPreviewImage } from "./copy-image";
import { fetchOgMeta, resolveUrl } from "./og-meta";

export interface LinkPreview {
  title?: string;
  description?: string;
  imageBlobPath?: string;
}

/**
 * 북마크 주소의 og:title/og:description/og:image를 읽어온다. 트위터(X)처럼 아이프레임 자체를
 * 막아두는 사이트가 있어서, 실제로 그 페이지를 담는 대신 미리보기 카드로 대신 보여주기 위한
 * 용도다. 동기화 때 한 번만 가져오고(방문자 요청마다 호출 안 함), 실패해도 동기화 전체가
 * 깨지지 않게 항상 값이 있는 객체를 돌려준다.
 */
export async function fetchLinkPreview(url: string, postId: string, blockId: string): Promise<LinkPreview> {
  const fetched = await fetchOgMeta(url);
  if (!fetched) return {};

  const { meta } = fetched;
  let imageBlobPath: string | undefined;
  if (meta.image) {
    const imageUrl = resolveUrl(meta.image, url);
    if (imageUrl) {
      try {
        const { blobPath } = await copyLinkPreviewImage(postId, blockId, imageUrl);
        imageBlobPath = blobPath;
      } catch {
        // 미리보기 이미지 하나 실패했다고 북마크 카드 전체를 못 만들 이유는 없다 — 이미지만 빼고 계속한다.
      }
    }
  }

  return { title: meta.title, description: meta.description, imageBlobPath };
}
