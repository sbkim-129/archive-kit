/**
 * 사이트의 절대 주소. 카카오톡·디스코드 등에 링크를 공유했을 때 오픈 그래프 이미지 주소를 절대주소로 만드는 데 쓴다.
 * 클라우드플레어는 주소를 자동으로 알려 주지 않아서 환경변수 SITE_URL(예: https://my-archive.이름.workers.dev)로 받는다.
 */
export function siteUrl(): string {
  const url = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  return url || "http://localhost:3000";
}
