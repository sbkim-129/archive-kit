/**
 * 저장 경로 규칙. data/... 는 클라우드플레어 R2(비공개)의 JSON, assets/... 는 Supabase 사진 저장소(site-files)의 파일.
 * 사진은 `/api/file/<경로>` 주소로 열린다(next.config.ts rewrites).
 */

/** 사진 저장소의 경로(assets/...)를 사이트 주소로. 주소 규칙(`/api/file/`)은 여기 한 곳에만 둔다. */
export function fileUrl(path: string): string {
  return `/api/file/${path}`;
}

export const INDEX_PATH = "data/index.json";

/** 메뉴바 알림(노션 알림 DB를 동기화한 것). */
export const NOTIFICATIONS_PATH = "data/notifications.json";

export function postPath(postId: string): string {
  return `data/posts/${postId}.json`;
}

/** 동기화가 이미 복사한 사진 목록(글마다). 나눠서 동기화할 때 같은 사진을 다시 복사하지 않으려고. R2에 둔다. */
export function assetManifestPath(postId: string): string {
  return `data/asset-manifests/${postId}.json`;
}

export function backupPath(dateKey: string): string {
  return `data/backups/${dateKey}.json`;
}

/**
 * 경로에 postId를 넣어 어느 글 소속 사진인지 알 수 있게 둔다. (예전엔 /api/file 라우트가 이걸 보고 공개 범위를
 * 검사했지만, 2026-09부터 사진은 검사 없이 바로 이어준다 — DEV-SPEC 9장. 경로 규칙은 저장된 데이터 때문에 그대로 둔다.)
 */
export function notionAssetPath(postId: string, blockId: string, ext: string): string {
  return `assets/notion/${postId}/${blockId}${ext}`;
}

export function htmlAssetPath(postId: string, hash: string, ext: string): string {
  return `assets/html/${postId}/${hash}${ext}`;
}

export function coverPath(pageId: string, ext: string): string {
  return `assets/covers/${pageId}${ext}`;
}

/**
 * 스티커 등 에셋 라이브러리. 홈·페어·글 어디서든 재사용하는 장식용이라
 * 특정 글에 속하지 않는다. (DEV-SPEC 5장)
 */
export const ASSET_LIBRARY_PREFIX = "assets/library/";

export function assetLibraryPath(id: string, ext: string): string {
  return `${ASSET_LIBRARY_PREFIX}${id}${ext}`;
}

/** 네비게이션 "친구" 링크의 미리보기 이미지. 에셋 라이브러리 밑에 둔다. */
export function friendLinkPreviewPath(id: string, ext: string): string {
  return `${ASSET_LIBRARY_PREFIX}friend-links/${id}${ext}`;
}
