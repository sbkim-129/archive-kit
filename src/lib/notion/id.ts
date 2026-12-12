import type { IndexDocument } from "./types";

/** 노션 URL에서 복사한 ID는 대시(-)가 없을 때가 많다. 저장된 ID는 대시가 있는 UUID 형식이라 맞춰준다. */
function resolveRecordId<T>(records: Record<string, T>, rawId: string): string | null {
  if (records[rawId]) return rawId;

  const target = rawId.replace(/-/g, "").toLowerCase();
  const found = Object.keys(records).find((id) => id.replace(/-/g, "").toLowerCase() === target);
  return found ?? null;
}

export function resolvePostId(index: IndexDocument, rawId: string): string | null {
  return resolveRecordId(index.posts, rawId);
}

/** 페어는 노션 ID 말고 사이트에서 정한 주소 이름(slug, readSiteIndex가 붙여 둠)으로도 찾는다. */
export function resolvePairId(index: IndexDocument, rawId: string): string | null {
  const byId = resolveRecordId(index.pairs, rawId);
  if (byId) return byId;
  const slug = rawId.toLowerCase();
  return Object.values(index.pairs).find((p) => p.slug === slug)?.id ?? null;
}
