import { NextResponse } from "next/server";
import { readNotificationsCached, visibleNotifications } from "@/lib/notifications/store";
import { anniversaryNotifications } from "@/lib/notifications/anniversaries";
import { readSiteIndex } from "@/lib/site-index";

// 오늘 알림 시간이 지났는지 매번 지금 시각으로 판단해야 해서 정적으로 굳히지 않는다.
export const dynamic = "force-dynamic";

/**
 * 메뉴바 🔔 알림 목록. 누구나 읽을 수 있다. 노션은 부르지 않고 동기화 때 저장해 둔 것만 읽는다.
 * 알림마다 가장 최근에 뜬 회차(오늘 시간이 지났으면 오늘, 아니면 어제) 하나씩 내려준다.
 * 페어 기념일(100일 단위·주년·캐릭터 생일)도 함께 — 한 달 전·일주일 전·3일 전에 미리, 당일 0시에 한 번 더.
 */
export async function GET() {
  const [doc, index] = await Promise.all([
    readNotificationsCached().catch(() => null),
    readSiteIndex().catch(() => null),
  ]);
  const now = Date.now();
  // 노션 알림 + 페어 기념일(시작일·생일로 자동 계산). 최신순.
  const items = [
    ...anniversaryNotifications(Object.values(index?.pairs ?? {}), now),
    ...visibleNotifications(doc, now),
  ].sort((a, b) => b.showAt.localeCompare(a.showAt));
  return NextResponse.json(
    { items },
    // 같은 응답을 1분 동안 함께 쓴다 — 알림은 최대 1분 늦게 뜰 수 있다.
    { headers: { "Cache-Control": "public, s-maxage=60" } },
  );
}
