import { countedFetch, SubrequestBudgetExhausted } from "@/lib/hosting/subrequests";
import type { PageObjectResponse } from "@notionhq/client";
import { saveAsset } from "@/lib/storage/assets";
import { getCoverSourceUrl } from "@/lib/notion/posts";
import { notionAssetPath, coverPath, friendLinkPreviewPath } from "@/config/paths";
import { extFromContentType, guessExtFromUrl } from "./asset-utils";
import { PREVIEW_IMAGE_HEADERS } from "./og-meta";

/**
 * 원본 파일을 받아오지 못했다(원본 주소가 죽었거나, 퍼가기를 막았거나, 그림이 아님).
 * 우리 쪽(사진 저장소) 문제와 구분하려고 따로 둔다 — 원본 문제는 다시 해도 같으니 그 사진만 빼고 계속하고,
 * 저장소 문제는 잠깐일 수 있으니 그 글을 다음 동기화에서 다시 한다(lib/sync/run-sync.ts).
 */
export class SourceUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SourceUnavailableError";
  }
}

interface DownloadOptions {
  /** 노션 밖 사이트의 미리보기 이미지는 브라우저처럼 보이는 머리말을 붙여야 받아지는 곳이 있다. */
  headers?: Record<string, string>;
  /**
   * 받아온 게 그림이 아니면(오류 페이지 HTML 등) 저장하지 않고 실패로 본다. 남의 사이트에서 가져오는
   * SVG도 받지 않는다 — 안에 스크립트를 담을 수 있는데 우리 주소(/api/file)로 열리게 되니까.
   */
  requireImage?: boolean;
}

async function downloadAndStore(
  pathnameFor: (ext: string) => string,
  sourceUrl: string,
  options: DownloadOptions = {},
): Promise<{ blobPath: string; contentType: string }> {
  let res: Response;
  let buffer: Buffer;
  try {
    res = await countedFetch(sourceUrl, options.headers ? { headers: options.headers } : undefined);
    if (!res.ok) throw new SourceUnavailableError(`원본 파일이 열리지 않아요 (${res.status}): ${sourceUrl}`);
    buffer = Buffer.from(await res.arrayBuffer());
  } catch (error) {
    if (error instanceof SubrequestBudgetExhausted || error instanceof SourceUnavailableError) throw error;
    throw new SourceUnavailableError(
      `원본 파일을 받지 못했어요 (${error instanceof Error ? error.message : "알 수 없는 오류"}): ${sourceUrl}`,
    );
  }
  const contentType = res.headers.get("content-type") ?? "application/octet-stream";
  if (options.requireImage && (!/^image\//i.test(contentType) || /svg/i.test(contentType))) {
    throw new SourceUnavailableError(`그림 파일이 아니에요 (${contentType}): ${sourceUrl}`);
  }
  const ext = guessExtFromUrl(sourceUrl) ?? extFromContentType(contentType);
  const result = await saveAsset(pathnameFor(ext), buffer, contentType);
  return { blobPath: result.pathname, contentType };
}

/**
 * 노션의 임시 파일 URL(약 1시간 뒤 만료)을 내려받아 사진 저장소(Supabase)에 영구 저장한다.
 * 파일 이름은 블록 ID 기반. (DEV-SPEC 3장)
 */
export function copyNotionFile(postId: string, blockId: string, sourceUrl: string) {
  return downloadAndStore((ext) => notionAssetPath(postId, blockId, ext), sourceUrl);
}

/** 페이지 커버(노션 페이지 커버 이미지)를 사진 저장소로 복사한다. */
export function copyCover(pageId: string, sourceUrl: string) {
  return downloadAndStore((ext) => coverPath(pageId, ext), sourceUrl);
}

/** 노션 커버 주소에서 매번 바뀌는 서명(?X-Amz-… 등)을 뺀 부분. 이 값이 같으면 커버 파일이 안 바뀐 것이다. */
export function coverKeyOf(url: string): string {
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return url;
  }
}

/**
 * 페이지 커버를 사진 저장소에 복사한다 — 단, 지난 동기화와 같은 노션 커버면 다시 올리지 않고 예전 복사본을 그대로 쓴다.
 * (예전엔 동기화 때마다 모든 커버를 새로 올려서 Blob 올리기 횟수 한도를 금방 써버렸다.)
 * 노션에 커버가 없으면 null. copied는 이번에 실제로 올렸는지.
 */
export async function copyCoverIfChanged(
  page: PageObjectResponse,
  prev: { coverPath: string | null; coverSourceKey?: string | null } | undefined,
): Promise<{ coverPath: string; coverSourceKey: string; copied: boolean } | null> {
  const url = getCoverSourceUrl(page);
  if (!url) return null;
  const key = coverKeyOf(url);
  if (prev?.coverPath && prev.coverSourceKey === key) {
    return { coverPath: prev.coverPath, coverSourceKey: key, copied: false };
  }
  const cover = await copyCover(page.id, url);
  return { coverPath: cover.blobPath, coverSourceKey: key, copied: true };
}

/** 북마크 블록의 미리보기 이미지(남의 사이트 og:image)를 사진 저장소로 복사한다. */
export function copyLinkPreviewImage(postId: string, blockId: string, sourceUrl: string) {
  return downloadAndStore((ext) => notionAssetPath(postId, `${blockId}-preview`, ext), sourceUrl, {
    headers: PREVIEW_IMAGE_HEADERS,
    requireImage: true,
  });
}

/** 네비게이션 "친구" 링크의 오픈 그래프 이미지(없으면 사이트 아이콘)를 사진 저장소로 복사한다. */
export function copyFriendLinkPreview(id: string, sourceUrl: string) {
  return downloadAndStore((ext) => friendLinkPreviewPath(id, ext), sourceUrl, {
    headers: PREVIEW_IMAGE_HEADERS,
    requireImage: true,
  });
}
