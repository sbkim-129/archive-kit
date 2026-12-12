import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { INDEX_PATH } from "@/config/paths";
import { readJson, writeJson } from "@/lib/storage/data-store";
import { INDEX_CACHE_TAG } from "@/lib/storage/index-cache";
import { refreshPublicPages } from "@/lib/cache/pages";
import { clearCache } from "@/lib/cache/data-cache";
import type { IndexDocument } from "@/lib/notion/types";

/**
 * 숨김 글 복구. 동기화는 삭제를 하지 않으니, 복구는 hidden 표시만 되돌린다.
 * 노션 쪽 상태(작성 완료)가 실제로 돌아오지 않으면 다음 동기화 때 다시 숨겨진다.
 */
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { id } = await context.params;
  const index = await readJson<IndexDocument>(INDEX_PATH);
  const post = index?.posts[id];
  if (!index || !post) {
    return NextResponse.json({ error: "글을 찾을 수 없습니다." }, { status: 404 });
  }

  index.posts[id] = { ...post, hidden: false, hiddenReason: null };
  await writeJson(INDEX_PATH, index);
  clearCache(INDEX_CACHE_TAG);
  refreshPublicPages();

  return NextResponse.json({ ok: true });
}
