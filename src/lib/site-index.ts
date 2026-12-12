import { readIndexCached } from "@/lib/storage/index-cache";
import { readPairSlugs } from "@/lib/decor";
import type { IndexDocument } from "@/lib/notion/types";

/**
 * 화면에서 쓰는 목차: 동기화가 만든 목차(readIndexCached)에 사이트에서 정한 페어 주소 이름(slug)을 붙인다.
 * 페어 링크(pairHref)와 주소 이름으로 페어 찾기(resolvePairId)가 이 값을 쓴다.
 */
export async function readSiteIndex(): Promise<IndexDocument | null> {
  const [index, slugs] = await Promise.all([
    readIndexCached(),
    readPairSlugs().catch(() => ({}) as Record<string, string>),
  ]);
  if (!index) return index;
  const pairs = Object.fromEntries(
    Object.entries(index.pairs).map(([id, pair]) => [id, slugs[id] ? { ...pair, slug: slugs[id] } : pair]),
  );
  return { ...index, pairs };
}
