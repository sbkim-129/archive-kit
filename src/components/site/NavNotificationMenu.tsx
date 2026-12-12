"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicNotification } from "@/lib/notifications/types";

/**
 * 메뉴바 🔔 알림. 매일 정한 시간에 뜨는 알림의 가장 최근 회차를 /api/notifications에서 받아 오고,
 * "읽음"은 방문자 각자의 브라우저에 회차(알림+날짜)별로 기억한다 — 다음 날 그 시간이 되면 다시 안 읽음.
 * 목록을 열면 전부 읽음.
 *
 * 목록에는 "이번 방문 동안 받은 알림"만 보여준다: 들어왔을 때 안 읽은 것 + 머무는 동안 새로 뜬 것.
 * 읽은 알림은 이번 방문 동안은 목록에 남아 있다가, 새로고침(다시 접속)하면 사라진다.
 */

const READ_KEY = "pa-notifications-read";
/** 읽은 회차를 너무 많이 쌓아 두지 않게 — 최근 것만 남긴다. */
const MAX_READ_IDS = 300;
const REFRESH_MS = 5 * 60_000;

/**
 * 이번 방문 동안 목록에 보여줄 회차들. 모듈 변수라서 사이트 안에서 페이지를 옮겨도(화면만 바뀜) 유지되고,
 * 새로고침하면 비워진다.
 */
const sessionKeys = new Set<string>();

function loadReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : []);
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...ids].slice(-MAX_READ_IDS)));
  } catch {
    // 개인 정보 보호 모드 등 저장이 막힌 브라우저 — 이번 방문 동안만 기억한다.
  }
}

export function useNotifications() {
  const [items, setItems] = useState<PublicNotification[] | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  /** 이번에 목록을 열 때 새로 읽음이 된 알림 — "NEW" 표시용. */
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set());
  const lastFetch = useRef(0);

  useEffect(() => {
    let alive = true;
    const load = () => {
      lastFetch.current = Date.now();
      fetch("/api/notifications")
        .then((res) => (res.ok ? res.json() : null))
        .then((body: { items?: PublicNotification[] } | null) => {
          if (!alive || !body) return;
          const read = loadReadIds();
          const all = body.items ?? [];
          // 안 읽은 회차는 이번 방문 목록에 넣는다. 이미 읽은 건(지난 방문에 읽음) 목록에 안 넣는다.
          for (const n of all) if (!read.has(n.key)) sessionKeys.add(n.key);
          setReadIds(read);
          setItems(all.filter((n) => sessionKeys.has(n.key)));
        })
        .catch(() => {});
    };
    load();
    // 탭을 오래 열어 둔 사이에 알림 시간이 되어도 뜨게, 다시 볼 때·5분마다 새로 받아 온다.
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastFetch.current > 60_000) load();
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const unread = (items ?? []).filter((n) => !readIds.has(n.key));

  const markAllRead = useCallback(() => {
    if (unread.length === 0) {
      setFreshIds(new Set());
      return;
    }
    const ids = unread.map((n) => n.key);
    setFreshIds(new Set(ids));
    const next = new Set([...readIds, ...ids]);
    setReadIds(next);
    saveReadIds(next);
  }, [unread, readIds]);

  // 목록이 최신순이라 안 읽은 것 중 첫 번째가 가장 최근 알림.
  return { items, unreadCount: unread.length, latestUnread: unread[0] ?? null, freshIds, markAllRead };
}

function seoulParts(ms: number) {
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: `${get("year")}${get("month")}${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** 회차가 뜬 시각을 한국 시간 "오늘 21:00" / "어제 21:00"으로. */
function formatTime(iso: string): string {
  const at = seoulParts(new Date(iso).getTime());
  return `${at.day === seoulParts(Date.now()).day ? "오늘" : "어제"} ${at.time}`;
}

/** 알림에 보여줄 글: 내용(비었으면 제목). */
export function notificationText(n: PublicNotification): string {
  return n.body.trim() || n.title || "알림";
}

export function BellIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6.5 2.5 7.5h-17C4.5 15.5 6 13.5 6 9Z" strokeLinejoin="round" />
      <path d="M10 19.5a2 2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  );
}

export function NotificationList({ items, freshIds }: { items: PublicNotification[] | null; freshIds: Set<string> }) {
  if (items === null) {
    return (
      <p className="w-64 p-3 text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
        불러오는 중...
      </p>
    );
  }
  if (items.length === 0) {
    return (
      <p className="w-64 p-3 text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
        새 알림이 없어요.
      </p>
    );
  }
  return (
    <div
      className="no-scrollbar flex max-h-80 w-72 flex-col overflow-y-auto p-1.5 [&>*+*]:border-t [&>*+*]:border-[var(--pa-line)]"
      style={{ maxWidth: "calc(100vw - 16px)" }}
    >
      {items.map((n) => {
        // 노션 페이지 제목(예: "에덴 (1)")은 정리용이라 안 보여준다. 내용이 비었을 때만 제목으로 대신한다.
        const content = (
          <div className="flex items-start gap-1.5">
            {freshIds.has(n.key) && (
              <span
                className="mt-[2px] shrink-0 rounded-sm px-1 text-[9px] leading-[14px]"
                style={{ backgroundColor: "var(--pa-accent-filled)", color: "var(--pa-button-ink, #fff)" }}
              >
                NEW
              </span>
            )}
            <p
              className="m-0 min-w-0 flex-1 text-[12px] leading-relaxed whitespace-pre-line"
              style={{ color: "var(--pa-ink)" }}
            >
              {notificationText(n)}
            </p>
            <span className="mt-[2px] shrink-0 text-[10px]" style={{ color: "var(--pa-ink-faint)" }}>
              {formatTime(n.showAt)}
            </span>
          </div>
        );
        const className = "block rounded-md px-2 py-2 no-underline";
        return n.link ? (
          <a
            key={n.key}
            href={n.link}
            className={`${className} hover:opacity-80`}
            {...(n.link.startsWith("/") ? {} : { target: "_blank", rel: "noreferrer" })}
          >
            {content}
          </a>
        ) : (
          <div key={n.key} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
