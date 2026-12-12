import { getCloudflareContext } from "@opennextjs/cloudflare";
import { withRetry } from "./retry";

/**
 * 비공개 데이터 보관함(클라우드플레어 R2). 동기화 결과 JSON(목차 data/index.json, 글 본문 data/posts/*.json),
 * 매일 백업(data/backups/{daily,monthly}/*.json), 동기화가 사진을 이어서 복사하려고 적어 두는 목록(data/asset-manifests/*.json),
 * 긴 글의 블록을 이어 읽으려고 적어 두는 목록(data/block-checkpoints/*.json)을 둔다.
 * 사진은 Supabase(lib/storage/assets.ts), 꾸미기·방명록은 Supabase 표.
 * R2는 wrangler.jsonc의 DATA_BUCKET 연결로 읽고 쓴다 — 바깥 주소로는 열리지 않는다(비공개 글 본문이 여기 있다).
 */

/** 쓰는 기능만 적은 R2 모양(@cloudflare/workers-types를 따로 들이지 않으려고). */
interface R2BucketLike {
  get(key: string): Promise<{ text(): Promise<string> } | null>;
  put(key: string, value: string, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
}

function bucket(): R2BucketLike {
  const env = getCloudflareContext().env as unknown as { DATA_BUCKET?: R2BucketLike };
  if (!env.DATA_BUCKET) {
    throw new Error("R2 보관함 연결(DATA_BUCKET)이 없어요. wrangler.jsonc의 r2_buckets 설정을 확인해 주세요.");
  }
  return env.DATA_BUCKET;
}

export async function readJson<T>(pathname: string): Promise<T | null> {
  return withRetry(async () => {
    const object = await bucket().get(pathname);
    if (!object) return null;
    return JSON.parse(await object.text()) as T;
  });
}

export async function writeJson(pathname: string, data: unknown): Promise<{ pathname: string }> {
  const body = JSON.stringify(data);
  await bucket().put(pathname, body, { httpMetadata: { contentType: "application/json" } });
  return { pathname };
}
