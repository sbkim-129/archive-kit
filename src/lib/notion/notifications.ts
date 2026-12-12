import type { PageObjectResponse } from "@notionhq/client";
import { NOTIFICATION_PROPS, NOTIFICATION_STATUS_SEND } from "@/config/notion";
import type { StoredNotification } from "@/lib/notifications/types";
import { getRichText, getSelect, getTitle, getUrl } from "./props";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 노션에 글자로 적은 시간을 "HH:MM"으로. 비어 있으면 0시. 읽을 수 없으면 null.
 * 받는 모양: 21:00, 9:30, 21시, 21시 30분, 오후 9시, 오후 9:30, 9pm
 */
export function parseDailyTime(text: string): string | null {
  const s = text.trim().toLowerCase().replace(/\s+/g, "");
  if (!s) return "00:00";
  const m = s.match(/^(오전|오후|am|pm)?(\d{1,2})(?::|시)?(\d{2})?분?(am|pm)?$/);
  if (!m) return null;
  let hour = Number(m[2]);
  const minute = m[3] ? Number(m[3]) : 0;
  const ampm = m[1] ?? m[4];
  if ((ampm === "오후" || ampm === "pm") && hour < 12) hour += 12;
  if ((ampm === "오전" || ampm === "am") && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return null;
  return `${pad(hour)}:${pad(minute)}`;
}

/** javascript: 같은 위험한 주소는 버린다. */
function safeLink(url: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed) || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) return trimmed;
  return null;
}

export function toStoredNotification(page: PageObjectResponse): StoredNotification {
  const props = page.properties;
  const send = getSelect(props, NOTIFICATION_PROPS.status) === NOTIFICATION_STATUS_SEND;
  const time = parseDailyTime(getRichText(props, NOTIFICATION_PROPS.time));
  return {
    id: page.id,
    title: getTitle(props, NOTIFICATION_PROPS.title),
    body: getRichText(props, NOTIFICATION_PROPS.body),
    time: time ?? "00:00",
    createdAt: page.created_time,
    link: safeLink(getUrl(props, NOTIFICATION_PROPS.link)),
    hidden: !send || !time,
    hiddenReason: !send ? "작성 중" : !time ? "시간 형식 확인" : null,
  };
}
