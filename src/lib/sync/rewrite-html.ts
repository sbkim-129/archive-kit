import { countedFetch } from "@/lib/hosting/subrequests";
import { saveAsset } from "@/lib/storage/assets";
import { fileUrl, htmlAssetPath } from "@/config/paths";
import { extFromContentType, guessExtFromUrl, hashString } from "./asset-utils";

const IMG_SRC_RE = /<img\b[^>]*?\ssrc=["']([^"']+)["']/gi;
const CSS_URL_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;

function findExternalUrls(html: string): string[] {
  const found = new Set<string>();
  for (const match of html.matchAll(IMG_SRC_RE)) {
    if (/^https?:\/\//i.test(match[1])) found.add(match[1]);
  }
  for (const match of html.matchAll(CSS_URL_RE)) {
    if (/^https?:\/\//i.test(match[2])) found.add(match[2]);
  }
  return [...found];
}

/**
 * HTML 블록 안의 외부 이미지·웹폰트 주소를 사진 저장소로 복사하고 `/api/file/...`로 치환한다.
 * (DEV-SPEC 4장 — HTML은 완전 격리되므로 스크립트는 다루지 않는다)
 */
export async function rewriteHtmlAssets(
  postId: string,
  html: string,
): Promise<{ html: string; copied: number }> {
  const urls = findExternalUrls(html);
  if (urls.length === 0) return { html, copied: 0 };

  let rewritten = html;
  let copied = 0;

  for (const url of urls) {
    try {
      const res = await countedFetch(url);
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") ?? "application/octet-stream";
      const ext = guessExtFromUrl(url) ?? extFromContentType(contentType);
      const hash = await hashString(url);
      const pathname = htmlAssetPath(postId, hash, ext);
      const buffer = Buffer.from(await res.arrayBuffer());
      await saveAsset(pathname, buffer, contentType);
      rewritten = rewritten.split(url).join(fileUrl(pathname));
      copied += 1;
    } catch {
      // 개별 리소스 하나가 실패해도 나머지 HTML은 그대로 둔다.
    }
  }

  return { html: rewritten, copied };
}
