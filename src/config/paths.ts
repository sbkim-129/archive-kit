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

/**
 * 노션 본문(블록)을 어디까지 읽었는지 적어 두는 곳(글마다). 블록이 아주 많은 글은 한 번의 동기화에서 다 못 읽어서,
 * 다음 동기화가 여기서부터 이어서 읽는다(lib/sync/block-checkpoint.ts). R2에 둔다.
 */
export function blockCheckpointPath(postId: string): string {
  return `data/block-checkpoints/${postId}.json`;
}

/**
 * 매일 백업. 날마다 하나씩(daily)과, 그달의 첫 백업을 따로 한 부(monthly) 둔다.
 * 날마다 것은 클라우드플레어 R2의 "수명 주기 규칙"으로 며칠 뒤 지우게 안내한다(SETUP-FOR-AI.md 4단계) —
 * 사이트 코드는 아무것도 지우지 않는다. 달마다 것은 그대로 쌓인다.
 * (2026-12 전에는 data/backups/<날짜>.json 하나였다. 그 파일들은 그대로 둔다.)
 */
export function dailyBackupPath(dateKey: string): string {
  return `data/backups/daily/${dateKey}.json`;
}

export function monthlyBackupPath(dateKey: string): string {
  return `data/backups/monthly/${dateKey}.json`;
}

/** 백업을 언제 시도했고 언제 성공했는지(백업이 중간에 끊겨도 동기화가 다시 걸려 넘어지지 않게). */
export const BACKUP_STATE_PATH = "data/backups/state.json";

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
