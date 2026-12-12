import { NextResponse } from "next/server";
import { clearHits, clientKey, countRecent, recordHit } from "@/lib/storage/rate-limit";
import { LOGIN_LIMIT } from "@/lib/auth/login-limit";
import { checkAdminPassword, createAdminSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";

  // 비밀번호 맞히기 막기: 같은 곳에서 정해진 시간 안에 여러 번 틀리면 잠시 막는다.
  const key = clientKey(request);
  if ((await countRecent("login-admin", key, LOGIN_LIMIT.windowMs)) >= LOGIN_LIMIT.maxFailures) {
    return NextResponse.json({ error: LOGIN_LIMIT.message }, { status: 429 });
  }

  try {
    if (!password || !checkAdminPassword(password)) {
      await recordHit("login-admin", key);
      return NextResponse.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 401 });
    }

    await clearHits("login-admin", key);
    await createAdminSession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    // 환경변수 설정 문제(ADMIN_PASSWORD/SESSION_SECRET)를 비밀번호 오류와 구분해서 보여준다.
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    console.error("관리자 로그인 실패", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
