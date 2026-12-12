/**
 * 예약 실행(정해진 시각마다 동기화)이 보낸 요청인지. 클라우드플레어 Cron이 worker.ts의 scheduled()를 부르면,
 * 거기서 "Authorization: Bearer <CRON_SECRET>" 머리글을 붙여 /api/cron/sync를 부른다.
 * CRON_SECRET이 없으면 아무 요청도 통과시키지 않는다.
 */
export function isScheduledRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && request.headers.get("authorization") === `Bearer ${secret}`;
}
