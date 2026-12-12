import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { readPairSlugs, writePairSlugs } from "@/lib/decor";
import { readIndexCached } from "@/lib/storage/index-cache";
import { pairSlugError, tidyPairSlug } from "@/lib/pairs/slug";

/** 페어 주소 이름 저장(관리자만). slug가 비어 있으면 주소 이름을 지워 원래 ID 주소로 돌아간다. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const pairId = body?.pairId;
  const raw = body?.slug;
  if (typeof pairId !== "string" || typeof raw !== "string") {
    return NextResponse.json({ error: "요청이 올바르지 않습니다." }, { status: 400 });
  }
  const index = await readIndexCached();
  if (!index?.pairs[pairId]) {
    return NextResponse.json({ error: "페어를 찾을 수 없어요." }, { status: 404 });
  }

  const slugs = { ...(await readPairSlugs()) };
  const slug = tidyPairSlug(raw);
  if (slug) {
    const error = pairSlugError(slug, pairId, slugs);
    if (error) return NextResponse.json({ error }, { status: 400 });
    slugs[pairId] = slug;
  } else {
    delete slugs[pairId];
  }

  try {
    await writePairSlugs(slugs);
    return NextResponse.json({ ok: true, slug: slug || null });
  } catch (error) {
    console.error("페어 주소 이름 저장 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
