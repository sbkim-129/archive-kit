import { deleteSupabaseFile, listSupabaseFiles, putSupabaseFile } from "./files";

/**
 * 사진 파일 저장·삭제·목록은 전부 이 함수들을 거친다(동기화의 노션 사진·커버·HTML 리소스, 스티커 등).
 * 사진은 Supabase 공개 저장소(site-files)에 두고, `/api/file/<경로>` 주소는 next.config.ts의 rewrites가
 * 그 파일로 이어준다(클라우드플레어에서는 Worker가 받아서 넘겨준다 — 사진마다 Worker 요청 1번). 저장소를 바꾸게 되면 이 파일과 files.ts만 고치면 된다.
 */
export async function saveAsset(pathname: string, body: Buffer, contentType: string): Promise<{ pathname: string }> {
  await putSupabaseFile(pathname, body, contentType);
  return { pathname };
}

export async function removeAsset(pathname: string): Promise<void> {
  await deleteSupabaseFile(pathname);
}

/** 한 폴더 바로 아래 사진 목록(스티커 라이브러리 등). */
export function listAssetFolder(folder: string) {
  return listSupabaseFiles(folder);
}
