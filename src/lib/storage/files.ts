import { getSupabase } from "./supabase";

/**
 * Supabase Storage의 사진 저장소. 사진(노션 본문·커버·HTML 블록 리소스·스티커 등)을 Blob과
 * **같은 경로**로 둔다 — 그래서 저장된 데이터 속 경로(assets/...)와 `/api/file/...` 주소를 고칠 필요가 없다.
 *
 * 공개 저장소(public bucket)다. 목록 보기 규칙을 만들지 않아서 파일 목록은 아무도 못 보고,
 * 경로(글·블록의 긴 무작위 ID)를 아는 사람만 열 수 있다. 비공개 글의 사진도 마찬가지 —
 * 개인 블로그라 이 정도로 충분하다고 정했다(DEV-SPEC 9장).
 */
export const FILES_BUCKET = "site-files";

/** 같은 경로에 새 파일을 덮어쓸 수 있어서(커버 교체 등) 너무 오래 보관하지 않게 한다. */
const CACHE_SECONDS = "3600";

let bucketReady = false;

/** 사진 저장소가 없으면 만든다(처음 한 번). */
export async function ensureFilesBucket(): Promise<void> {
  if (bucketReady) return;
  const supabase = getSupabase();
  const { data } = await supabase.storage.getBucket(FILES_BUCKET);
  if (!data) {
    const { error } = await supabase.storage.createBucket(FILES_BUCKET, { public: true });
    if (error && !/already exists/i.test(error.message)) {
      throw new Error(`Supabase 사진 저장소 만들기 실패: ${error.message}`);
    }
  }
  bucketReady = true;
}

export async function putSupabaseFile(pathname: string, body: Buffer, contentType: string): Promise<void> {
  await ensureFilesBucket();
  const { error } = await getSupabase()
    .storage.from(FILES_BUCKET)
    .upload(pathname, body, { contentType, upsert: true, cacheControl: CACHE_SECONDS });
  if (error) throw new Error(`Supabase 사진 올리기 실패 (${pathname}): ${error.message}`);
}

export async function deleteSupabaseFile(pathname: string): Promise<void> {
  const { error } = await getSupabase().storage.from(FILES_BUCKET).remove([pathname]);
  if (error) throw new Error(`Supabase 사진 지우기 실패 (${pathname}): ${error.message}`);
}

/** 한 폴더 바로 아래 파일들(하위 폴더는 빼고). 스티커 목록 등에 쓴다. */
export async function listSupabaseFiles(folder: string): Promise<{ pathname: string; size: number; uploadedAt: string }[]> {
  const dir = folder.replace(/\/+$/, "");
  const { data, error } = await getSupabase()
    .storage.from(FILES_BUCKET)
    .list(dir, { limit: 1000, sortBy: { column: "created_at", order: "asc" } });
  if (error) throw new Error(`Supabase 사진 목록 읽기 실패: ${error.message}`);
  return (data ?? [])
    .filter((item) => item.id !== null)
    .map((item) => ({
      pathname: `${dir}/${item.name}`,
      size: Number(item.metadata?.size ?? 0),
      uploadedAt: item.created_at ?? "",
    }));
}
