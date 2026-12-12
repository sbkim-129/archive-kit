import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "./session";

/**
 * 관리자 확인을 한곳에서(리팩토링 R2). 관리자만 쓰는 페이지·API는 맨 위에서 아래 둘 중 하나를 부른다.
 * `src/app/api/admin/` 아래 API가 이걸 빠뜨리면 테스트(guard.test.ts)가 실패한다.
 */

/** 관리자만 여는 페이지 맨 위에서 부른다. 로그인 안 했으면 로그인 화면(/admin)으로 보낸다. */
export async function requireAdminPage(): Promise<void> {
  if (!(await isAdminAuthenticated())) redirect("/admin");
}

/**
 * 관리자만 쓰는 API 맨 위에서 부른다. 로그인 안 했으면 돌려줄 401 응답을, 했으면 null을 준다.
 *   const denied = await denyUnlessAdmin();
 *   if (denied) return denied;
 */
export async function denyUnlessAdmin(): Promise<NextResponse | null> {
  if (await isAdminAuthenticated()) return null;
  return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
}
