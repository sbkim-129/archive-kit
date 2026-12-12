import { cachedRead } from "@/lib/cache/data-cache";
import { NOTIFICATIONS_PATH } from "@/config/paths";
import { readJson, writeJson } from "@/lib/storage/data-store";
import type { NotificationsDocument, PublicNotification } from "./types";

export const NOTIFICATIONS_CACHE_TAG = "notifications";

/** 알림은 동기화 때만 바뀐다. 1시간 재사용하고, 동기화가 끝나면 태그로 바로 비운다(run-sync). */
export const readNotificationsCached = cachedRead(
  () => readJson<NotificationsDocument>(NOTIFICATIONS_PATH),
  "notifications-document",
  NOTIFICATIONS_CACHE_TAG,
);

export function readNotifications(): Promise<NotificationsDocument | null> {
  return readJson<NotificationsDocument>(NOTIFICATIONS_PATH);
}

export async function writeNotifications(doc: NotificationsDocument): Promise<void> {
  await writeJson(NOTIFICATIONS_PATH, doc);
}

const DAY_MS = 86_400_000;

/** 그 순간의 한국 날짜 "YYYY-MM-DD". */
export function seoulDate(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(ms));
}

/** 매일 time(한국 시간)에 뜨는 알림이 지금 기준으로 가장 최근에 뜬 회차. 오늘 시간이 아직이면 어제 회차. */
export function latestOccurrence(time: string, now: number): { date: string; at: number } {
  const today = seoulDate(now);
  const at = Date.parse(`${today}T${time}:00+09:00`);
  if (at <= now) return { date: today, at };
  return { date: seoulDate(at - DAY_MS), at: at - DAY_MS };
}

/**
 * 지금 보여줄 알림: 숨김이 아닌 알림마다 가장 최근 회차 하나씩, 최신순.
 * 노션에서 만들기 전 회차는 없는 것으로 친다(오후 3시에 밤 9시 알림을 만들면 그날 밤 9시에 처음 뜬다).
 */
export function visibleNotifications(doc: NotificationsDocument | null, now: number, limit = 100): PublicNotification[] {
  if (!doc) return [];
  return Object.values(doc.items)
    .filter((n) => !n.hidden && typeof n.time === "string")
    .map((n) => ({ n, occ: latestOccurrence(n.time, now) }))
    .filter(({ n, occ }) => occ.at >= Date.parse(n.createdAt))
    .sort((a, b) => b.occ.at - a.occ.at)
    .slice(0, limit)
    .map(({ n, occ }) => ({
      id: n.id,
      key: `${n.id}@${occ.date}`,
      title: n.title,
      body: n.body,
      showAt: new Date(occ.at).toISOString(),
      link: n.link,
    }));
}
