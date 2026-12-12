import { isAdminAuthenticated, isViewerAuthenticated } from "./session";

/**
 * 방문자 페이지(홈·페어·글)에서 사람마다 달라지는 건 이 두 가지뿐이다.
 * - admin: 편집 버튼이 보이고, 숨김·비공개 글까지 목록과 본문에 나온다.
 * - viewer: 공용 비밀번호를 입력해서 비밀번호 글을 볼 수 있다.
 */
export interface VisitorAccess {
  admin: boolean;
  viewer: boolean;
}

/**
 * 로그인 표시(쿠키)가 없는 일반 방문자. 이 값으로 그린 페이지는 누구에게나 똑같으므로
 * 미리 만들어 CDN에 두고 그대로 내준다. (next.config.ts의 rewrites 참고)
 */
export const PUBLIC_ACCESS: VisitorAccess = { admin: false, viewer: false };

/** 로그인 표시가 있는 사람용(/live/...). 쿠키를 읽으므로 이 페이지는 요청마다 새로 만든다. */
export async function readVisitorAccess(): Promise<VisitorAccess> {
  const [admin, viewer] = await Promise.all([isAdminAuthenticated(), isViewerAuthenticated()]);
  return { admin, viewer };
}
