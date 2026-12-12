import { NextResponse } from "next/server";
import { readSiteSettings } from "@/lib/decor";

/**
 * 네비게이션 뮤직 플레이어는 페이지를 넘나들어도 재생이 끊기지 않아야 해서 루트 레이아웃에
 * 떠 있는 채로 유지된다(브라우저에서 한 번만 불러온다). 루트 레이아웃은 빌드 안전을 위해
 * 서버 컴포넌트에서 노션을 직접 부르지 않으므로, 이 값은 브라우저에서 이 라우트로 받아온다.
 * 어차피 모든 페이지에 이미 그대로 노출되는 정보라 방문자 누구나 볼 수 있다.
 */
export async function GET() {
  const settings = await readSiteSettings();
  return NextResponse.json({ navMusic: settings.navMusic ?? null });
}
