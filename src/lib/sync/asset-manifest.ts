import { assetManifestPath } from "@/config/paths";
import { readJson, writeJson } from "@/lib/storage/data-store";
import { SubrequestBudgetExhausted, trackRefusals } from "@/lib/hosting/subrequests";
import { coverKeyOf } from "./copy-image";

/**
 * 글 하나에서 이미 복사해 둔 사진·미리보기 목록. 블록 ID마다 "원본 주소(서명 뺀 부분)"와 결과를 적어 둔다.
 *
 * 왜 필요한가: 클라우드플레어 무료 플랜은 동기화 한 번에 바깥 호출을 50번까지만 할 수 있어서, 사진이 많은 글은
 * 한 번에 다 못 옮긴다. 여기 적어 둔 것은 다음 동기화에서 건너뛰므로, 몇 번에 나눠서라도 끝까지 옮겨진다.
 * 글을 고쳐도 원본 사진이 그대로면 다시 복사하지 않는 효과도 있다(노션 파일 주소는 서명만 바뀌고 경로는 같다).
 */
interface ManifestEntry {
  key: string;
  value: unknown;
}

export interface AssetManifest {
  postId: string;
  entries: Record<string, ManifestEntry>;
  changed: boolean;
}

export async function loadAssetManifest(postId: string): Promise<AssetManifest> {
  const stored = await readJson<{ entries: Record<string, ManifestEntry> }>(assetManifestPath(postId));
  return { postId, entries: stored?.entries ?? {}, changed: false };
}

export async function saveAssetManifest(manifest: AssetManifest): Promise<void> {
  if (!manifest.changed) return;
  await writeJson(assetManifestPath(manifest.postId), { entries: manifest.entries });
  manifest.changed = false;
}

/**
 * entryId(블록 ID 등)에 같은 원본으로 만든 결과가 있으면 그걸 쓰고, 없으면 produce로 새로 만들어 적어 둔다.
 * manifest가 없으면 그냥 produce를 부른다.
 * 만드는 도중 바깥 호출 한도에 걸렸으면(미리보기처럼 오류를 삼키는 경우 포함) 적지 않고 SubrequestBudgetExhausted를 던진다 —
 * 반쯤 만든 결과를 "다 했음"으로 적어 두면 다음 동기화에서 다시 안 만들기 때문이다.
 */
export async function reuseOrProduce<T>(
  manifest: AssetManifest | undefined,
  entryId: string,
  sourceUrl: string,
  produce: () => Promise<T>,
): Promise<{ value: T; reused: boolean }> {
  const key = coverKeyOf(sourceUrl);
  const hit = manifest?.entries[entryId];
  if (hit && hit.key === key) return { value: hit.value as T, reused: true };
  const outcome = await trackRefusals(produce);
  if (outcome.refused) throw new SubrequestBudgetExhausted();
  if ("error" in outcome) throw outcome.error;
  const value = outcome.result as T;
  if (manifest) {
    manifest.entries[entryId] = { key, value };
    manifest.changed = true;
  }
  return { value, reused: false };
}
