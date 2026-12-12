import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { readSiteSettings, writeSiteSettings, type SiteSettings } from "@/lib/decor";

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const settings = await readSiteSettings();
  return NextResponse.json({ settings });
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const hasSiteTitle = typeof body?.siteTitle === "string";
  const hasFavicon = typeof body?.faviconPath === "string" || body?.faviconPath === null;
  const hasNavMusic = typeof body?.navMusic === "object";
  const hasNavAsciiArt = typeof body?.navAsciiArt === "string" || body?.navAsciiArt === null;
  if (!hasSiteTitle && !hasFavicon && !hasNavMusic && !hasNavAsciiArt) {
    return NextResponse.json({ error: "요청이 올바르지 않습니다." }, { status: 400 });
  }

  try {
    // 헤더의 이름 고치기, 파비콘 바꾸기처럼 서로 다른 화면에서 각자 한 항목만 보낼 수 있어서,
    // 기존 값 위에 덮어써야(그냥 통째로 바꾸면 안 됨) 다른 화면에서 저장한 값이 사라지지 않는다.
    const existing = await readSiteSettings();
    const settings: SiteSettings = { ...existing };
    if (hasSiteTitle) settings.siteTitle = body.siteTitle;
    if (hasFavicon) settings.faviconPath = body.faviconPath ?? undefined;
    if (hasNavMusic) settings.navMusic = body.navMusic ?? undefined;
    if (hasNavAsciiArt) settings.navAsciiArt = body.navAsciiArt ?? undefined;
    await writeSiteSettings(settings);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("사이트 설정 저장 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
