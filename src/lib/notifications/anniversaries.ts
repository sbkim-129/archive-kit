import type { SyncedPair } from "@/lib/notion/types";
import type { PublicNotification } from "./types";
import { pairHref } from "@/lib/pairs/slug";

/**
 * 페어 기념일 알림 — 노션 알림 DB와 별개로, 페어 DB의 날짜로 자동 계산한다(따로 적을 필요 없음).
 * - 100일 단위: 시작일부터 지난 날수가 100, 200, 300…인 날(사이트의 D+ 표시와 같은 기준).
 * - 주년: 시작일과 같은 월·일(1주년, 2주년…).
 * - 캐릭터 생일: 페어 DB "유저 생일"·"상대 생일"의 월·일(연도는 안 본다).
 * 미리 알림은 한 달 전(D-30)·일주일 전(D-7)·3일 전(D-3) 세 번, 당일 0시(한국 시간)에 "오늘은 …" 알림. 지나간 기념일은 안 보여준다.
 */

const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 3_600_000;
/** 미리 알림 단계(며칠 전). 큰 것부터 — 단계마다 새 알림으로 한 번씩 뜬다. */
const PRE_STAGES = [30, 7, 3] as const;
/** 가장 먼저 알려주는 날(며칠 전). */
const PRE_DAYS = PRE_STAGES[0];

/** "YYYY-MM-DD"(뒤에 시각이 있어도 날짜만) → 날짜 번호. 읽을 수 없으면 null. */
function dayNumber(date: string): number | null {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  const n = Date.UTC(y, m - 1, d) / DAY_MS;
  return Number.isFinite(n) ? n : null;
}

/** 지금 이 순간의 한국 날짜 번호. */
function todayInSeoul(now: number): number {
  return Math.floor((now + KST_OFFSET_MS) / DAY_MS);
}

function yearOf(day: number): number {
  return new Date(day * DAY_MS).getUTCFullYear();
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** source의 월·일이 그 해 어느 날인지. 2월 29일은 평년엔 2월 28일로 친다. */
function sameMonthDayIn(source: string, year: number): number | null {
  const [, m, d] = source.slice(0, 10).split("-").map(Number);
  if (!m || !d) return null;
  const day = m === 2 && d === 29 && !isLeapYear(year) ? 28 : d;
  return Date.UTC(year, m - 1, day) / DAY_MS;
}

interface AnniversaryEvent {
  kind: string;
  emoji: string;
  /** "유진과 태오 함께한 지 300일" 같은 이름 부분. */
  label: string;
  /** 뒤에 덧붙일 설명(생일이 어느 페어인지 등). */
  context?: string;
}

/** 그 날(날짜 번호)에 이 페어에 해당하는 기념일들. */
function eventsOn(pair: SyncedPair, day: number): AnniversaryEvent[] {
  const events: AnniversaryEvent[] = [];
  const year = yearOf(day);

  const start = pair.startDate ? dayNumber(pair.startDate) : null;
  if (pair.startDate && start !== null) {
    const elapsed = day - start;
    if (elapsed > 0 && elapsed % 100 === 0) {
      events.push({ kind: `days${elapsed}`, emoji: "🎉", label: `${pair.name} 함께한 지 ${elapsed}일` });
    }
    const years = year - yearOf(start);
    if (years >= 1 && sameMonthDayIn(pair.startDate, year) === day) {
      events.push({ kind: `years${years}`, emoji: "🎉", label: `${pair.name} ${years}주년` });
    }
  }

  const birthdays: [string, string, string | null | undefined][] = [
    ["user", pair.userCharacter, pair.userBirthday],
    ["partner", pair.partnerCharacter, pair.partnerBirthday],
  ];
  for (const [who, name, birthday] of birthdays) {
    if (birthday && sameMonthDayIn(birthday, year) === day) {
      events.push({ kind: `birthday-${who}`, emoji: "🎂", label: `${name || "캐릭터"} 생일`, context: pair.name });
    }
  }
  return events;
}

/** 그 날 0시(한국 시간)의 ISO 시각. */
function startOfDayIso(day: number): string {
  return new Date(day * DAY_MS - KST_OFFSET_MS).toISOString();
}

/**
 * 지금 보여줄 기념일 알림들: 오늘이 기념일이면 당일 알림, 30일 안에 있으면 미리 알림.
 * 미리 알림은 지금 단계(30·7·3일 전 중 가장 가까운 것)로 하나만 — 단계가 바뀌면 다시 새 알림으로 뜬다.
 */
export function anniversaryNotifications(pairs: SyncedPair[], now: number): PublicNotification[] {
  const today = todayInSeoul(now);
  const result: PublicNotification[] = [];

  for (const pair of pairs) {
    for (let ahead = 0; ahead <= PRE_DAYS; ahead++) {
      const day = today + ahead;
      const dateKey = new Date(day * DAY_MS).toISOString().slice(0, 10);
      for (const event of eventsOn(pair, day)) {
        const id = `anniv:${pair.id}:${event.kind}:${dateKey}`;
        const isToday = ahead === 0;
        // 남은 날에 맞는 단계(예: 5일 남았으면 7일 전 단계). 그 단계가 시작된 날 0시를 알림 시각으로 둔다.
        const stage = [...PRE_STAGES].reverse().find((s) => ahead <= s) ?? PRE_DAYS;
        result.push({
          id,
          // 단계마다 다른 열쇠라 한 달 전·일주일 전·3일 전·당일에 한 번씩 새 알림으로 뜬다(읽으면 그 단계는 끝).
          key: `${id}@${isToday ? "day" : `pre${stage}`}`,
          title: "기념일",
          body: isToday
            ? `${event.emoji} 오늘은 ${event.label}이에요${event.context ? ` · ${event.context}` : ""}`
            : `D-${ahead} · ${event.label}${event.context ? ` (${event.context})` : ""}`,
          showAt: startOfDayIso(isToday ? today : day - stage),
          link: pairHref(pair),
        });
      }
    }
  }
  return result;
}
