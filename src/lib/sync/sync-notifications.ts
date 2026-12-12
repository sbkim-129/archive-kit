import { listAllNotificationPages } from "@/lib/notion/queries";
import { toStoredNotification } from "@/lib/notion/notifications";
import { readNotifications, writeNotifications } from "@/lib/notifications/store";
import type { NotificationsDocument } from "@/lib/notifications/types";

/**
 * 노션 알림 DB 동기화. 글과 같은 규칙으로 아무것도 지우지 않는다 — 노션에서 사라진 알림은 숨김만 표시한다.
 * 돌려주는 값은 지금 "보내기" 상태인 알림 수(노출 시각이 아직 안 된 것 포함).
 */
export async function syncNotifications(): Promise<number> {
  const [pages, previous] = await Promise.all([listAllNotificationPages(), readNotifications()]);

  const items: NotificationsDocument["items"] = {};
  for (const page of pages) items[page.id] = toStoredNotification(page);

  for (const [id, prev] of Object.entries(previous?.items ?? {})) {
    if (items[id]) continue;
    items[id] = { ...prev, hidden: true, hiddenReason: "노션에서 사라짐" };
  }

  await writeNotifications({ syncedAt: new Date().toISOString(), items });
  return Object.values(items).filter((n) => !n.hidden).length;
}
