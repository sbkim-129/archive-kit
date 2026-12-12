import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { readSiteSettings, writeSiteSettings, type FriendLink } from "@/lib/decor";
import { fetchOgMeta, resolveUrl, type OgMeta } from "@/lib/sync/og-meta";
import { copyFriendLinkPreview } from "@/lib/sync/copy-image";

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    return new URL(withScheme).toString();
  } catch {
    return null;
  }
}

function previewImageCandidates(meta: OgMeta, pageUrl: string): string[] {
  const raw = [meta.image, meta.icon, "/favicon.ico"];
  const urls = raw.flatMap((r) => (r ? [resolveUrl(r, pageUrl)] : [])).filter((u): u is string => !!u);
  return [...new Set(urls)];
}

/**
 * 후보 주소를 차례로 받아서 처음 받아지는 그림을 사진 저장소에 복사한다. 못 받으면 undefined.
 * 저장 이름에 시각을 붙인다 — 같은 이름에 덮어쓰면 브라우저·CDN이 예전 그림을 계속 보여줘서.
 */
async function copyFirstImage(linkId: string, candidates: string[]): Promise<string | undefined> {
  const version = Date.now().toString(36);
  for (const candidate of candidates) {
    try {
      const { blobPath } = await copyFriendLinkPreview(`${linkId}-${version}`, candidate);
      return blobPath;
    } catch {
      // 하나 실패했다고 멈출 이유는 없다 — 다음 후보로.
    }
  }
  return undefined;
}

/**
 * 친구 링크를 추가할 때 그 주소의 오픈 그래프(제목·설명·이미지)를 한 번만 읽어와 저장해둔다.
 * 북마크 블록과 같은 방식(og-meta.ts)을 쓴다 — 방문자 요청마다 부르지 않는다.
 */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const rawUrl = typeof body?.url === "string" ? body.url : "";
  const url = normalizeUrl(rawUrl);
  if (!url) {
    return NextResponse.json({ error: "링크 주소가 올바르지 않습니다." }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const fetched = await fetchOgMeta(url);
  const meta = fetched?.meta ?? {};

  // 대표 이미지(og:image) → 사이트 아이콘 → /favicon.ico 순서로, 받아지는 첫 그림을 쓴다.
  // 손으로 만든 갠홈은 og 태그 없이 파비콘만 있는 경우가 많아서.
  const imagePath = await copyFirstImage(id, previewImageCandidates(meta, url));

  const rawName = typeof body?.name === "string" ? body.name.trim() : "";
  const link: FriendLink = {
    id,
    name: rawName || meta.title || url,
    url,
    imagePath,
    description: meta.description,
  };

  // 저장은 하되, 무엇을 못 가져왔는지 편집 화면에 알려준다(예전엔 조용히 빈 카드만 생겼다).
  const warning = !fetched
    ? "그 주소를 열지 못해서 미리보기를 못 가져왔어요. 링크는 추가했어요."
    : !imagePath
      ? "미리보기 이미지를 찾지 못했어요. 링크는 추가했어요."
      : undefined;

  try {
    const settings = await readSiteSettings();
    const friendLinks = [...(settings.friendLinks ?? []), link];
    await writeSiteSettings({ ...settings, friendLinks });
    return NextResponse.json({ link, warning });
  } catch (error) {
    console.error("친구 링크 저장 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * 친구 링크 고치기: 링크 주소, 이름, 미리보기 이미지(그림 주소를 넣으면 사진 저장소에 복사해 바꾼다).
 * 자동으로 못 가져온 사이트나, 가져온 그림이 마음에 안 들 때 쓴다.
 */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "id가 필요합니다." }, { status: 400 });
  }

  try {
    const settings = await readSiteSettings();
    const links = settings.friendLinks ?? [];
    const current = links.find((l) => l.id === id);
    if (!current) {
      return NextResponse.json({ error: "그 친구 링크를 찾지 못했어요." }, { status: 404 });
    }

    const next: FriendLink = { ...current };
    if (typeof body?.url === "string" && body.url.trim()) {
      const url = normalizeUrl(body.url);
      if (!url) {
        return NextResponse.json({ error: "링크 주소가 올바르지 않습니다." }, { status: 400 });
      }
      next.url = url;
    }
    if (typeof body?.name === "string") {
      next.name = body.name.trim() || current.name;
    }
    if (typeof body?.imageUrl === "string" && body.imageUrl.trim()) {
      const imageUrl = normalizeUrl(body.imageUrl);
      if (!imageUrl) {
        return NextResponse.json({ error: "이미지 주소가 올바르지 않습니다." }, { status: 400 });
      }
      const imagePath = await copyFirstImage(id, [imageUrl]);
      if (!imagePath) {
        return NextResponse.json(
          { error: "그 주소에서 그림을 받지 못했어요. 그림 자체의 주소(…png, …jpg 등)인지 확인해 주세요." },
          { status: 400 },
        );
      }
      next.imagePath = imagePath;
    } else if (body?.removeImage === true) {
      next.imagePath = undefined;
    }

    const friendLinks = links.map((l) => (l.id === id ? next : l));
    await writeSiteSettings({ ...settings, friendLinks });
    return NextResponse.json({ link: next });
  } catch (error) {
    console.error("친구 링크 수정 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id가 필요합니다." }, { status: 400 });
  }

  try {
    const settings = await readSiteSettings();
    const friendLinks = (settings.friendLinks ?? []).filter((l) => l.id !== id);
    await writeSiteSettings({ ...settings, friendLinks });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("친구 링크 삭제 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
