"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { FriendLink } from "@/lib/decor";
import { NavGuestbookMenu } from "./NavGuestbookMenu";
import { BellIcon, NotificationList, notificationText, useNotifications } from "./NavNotificationMenu";
import { NAV_MUSIC_DEFAULT_SKIN, useNavMusic } from "./NavMusicProvider";
import { MusicPlayerView } from "@/components/widgets/MusicPlayerWidget";
import { trackLabel, type MusicSkin } from "@/lib/widgets/music";
import { fileUrl } from "@/config/paths";
import { DEFAULT_SITE_TITLE } from "@/config/site";

export interface Crumb {
  label: string;
  /** 없으면 지금 보고 있는 화면(클릭 안 됨) */
  href?: string;
}

type MenuKey = "header" | "guestbook" | "friends" | "music" | "notifications" | "settings" | null;

/** macOS 메뉴바처럼, 이름을 누르면 바로 아래에 드롭다운이 펼쳐진다. 한 번에 하나만 열린다. */
function MenuButton({
  label,
  ariaLabel,
  isOpen,
  onToggle,
  align = "left",
  children,
}: {
  label: React.ReactNode;
  ariaLabel?: string;
  isOpen: boolean;
  onToggle: () => void;
  align?: "left" | "right";
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={onToggle}
        className="pa-menu-button relative z-50 flex h-[36px] items-center px-2.5 text-[13px]"
        data-open={isOpen ? "" : undefined}
        style={{
          backgroundColor: isOpen ? "var(--pa-accent-soft)" : "transparent",
          color: "var(--pa-ink)",
        }}
      >
        {label}
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={onToggle} />
          <div
            className={`pa-menu-panel absolute top-[36px] z-50 overflow-hidden rounded-lg border shadow-lg ${
              align === "left" ? "left-0" : "right-0"
            }`}
            style={{ borderColor: "var(--pa-line)", backgroundColor: "var(--pa-paper)" }}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}

function FriendsMenu({ friendLinks }: { friendLinks: FriendLink[] }) {
  if (friendLinks.length === 0) {
    return (
      <p className="w-56 p-3 text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
        아직 등록된 친구 링크가 없어요.
      </p>
    );
  }
  return (
    <div className="no-scrollbar flex max-h-72 w-64 flex-col gap-1 overflow-y-auto p-1.5">
      {friendLinks.map((link) => (
        <a
          key={link.id}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2.5 rounded-md p-1.5 no-underline hover:opacity-80"
        >
          {link.imagePath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fileUrl(link.imagePath)} alt="" className="h-9 w-9 shrink-0 rounded object-cover" />
          ) : (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded text-[9px]"
              style={{ backgroundColor: "var(--pa-accent-soft)", color: "var(--pa-accent)" }}
            >
              링크
            </div>
          )}
          <span className="min-w-0 truncate text-[12px]" style={{ color: "var(--pa-ink)" }}>
            {link.name}
          </span>
        </a>
      ))}
    </div>
  );
}

/** 드롭다운 플레이어 크기(곡 목록 제외). 곡 목록이 있으면 세로형은 아래로, 가로형은 옆으로 넓힌다. */
const NAV_PLAYER_SIZE: Record<MusicSkin, { w: number; h: number }> = {
  lp: { w: 250, h: 280 },
  card: { w: 250, h: 350 },
  cassette: { w: 270, h: 240 },
  cd: { w: 290, h: 250 },
  ipod: { w: 220, h: 340 },
  mp3: { w: 270, h: 84 },
  simple: { w: 200, h: 150 },
};

/** 재생 중일 때 버튼 안에서 까딱거리는 막대 세 개. */
function EqBars() {
  return (
    <span className="flex h-2.5 items-end gap-[1.5px]">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: 2,
            height: "100%",
            backgroundColor: "white",
            transformOrigin: "bottom",
            animation: `pa-eq ${0.55 + i * 0.12}s ease-in-out infinite alternate`,
          }}
        />
      ))}
    </span>
  );
}

/**
 * 네비게이션 오른쪽 음악 메뉴. 누르면 뮤직 플레이어 위젯과 같은 모습의 플레이어가 드롭다운으로 펼쳐진다.
 * 실제 플레이어와 재생 상태는 루트 레이아웃의 NavMusicProvider가 들고 있어서, 드롭다운을 닫거나
 * 페이지를 옮겨도 재생이 끊기지 않는다.
 */
function NavMusicMenu({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  const music = useNavMusic();
  const { setting, tracks, videoIds, playing, index } = music;
  if (!setting || tracks.length === 0) return null;

  const skin = setting.skin ?? NAV_MUSIC_DEFAULT_SKIN;
  const current = Math.min(index, tracks.length - 1);
  const title = trackLabel(tracks[current], current, tracks.length);
  const showList = tracks.length > 1 && setting.showTrackList !== false;
  const horizontal = showList && setting.listLayout === "horizontal";
  const size = NAV_PLAYER_SIZE[skin];
  const width = size.w + (horizontal ? 190 : 0);
  const height = size.h + (showList && !horizontal ? 140 : 0);

  return (
    <MenuButton
      align="right"
      ariaLabel="음악 플레이어"
      isOpen={isOpen}
      onToggle={onToggle}
      label={
        <span className="flex items-center gap-1.5">
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: "var(--pa-accent-filled)", color: "var(--pa-button-ink, #fff)" }}
          >
            {playing ? <EqBars /> : <span className="text-[10px] leading-none">♪</span>}
          </span>
          {title && (
            <span className="hidden max-w-[110px] truncate text-[11px] sm:inline" style={{ color: "var(--pa-ink-muted)" }}>
              {title}
            </span>
          )}
        </span>
      }
    >
      <div style={{ width, height, maxWidth: "calc(100vw - 16px)" }}>
        <MusicPlayerView
          settings={setting}
          tracks={tracks}
          videoIds={videoIds}
          controller={music}
          defaultSkin={NAV_MUSIC_DEFAULT_SKIN}
        />
      </div>
    </MenuButton>
  );
}

export function SiteHeader({
  crumbs,
  admin,
  editHref,
  themeHref,
  siteTitle,
  friendLinks = [],
  navAsciiArt,
}: {
  /** 페어 페이지 등에서 사이트 이름 옆에 덧붙는 경로. 예: [{label:"페어 이름", href:"/pairs/…"}, {label:"글 제목"}] */
  crumbs?: Crumb[];
  admin: boolean;
  editHref: string;
  themeHref: string;
  /** 비우면 "페어 아카이브". 홈·페어·글 어디서나 같은 값을 쓰는 사이트 전역 설정이라 더블클릭하면 바로 저장한다. */
  siteTitle?: string;
  /** 네비게이션 "친구" 메뉴에 보여줄 링크 목록. */
  friendLinks?: FriendLink[];
  /** 네비게이션 오른쪽의 장식용 아스키아트. 비우면 안 보인다. */
  navAsciiArt?: string;
}) {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [title, setTitle] = useState(siteTitle || DEFAULT_SITE_TITLE);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draft, setDraft] = useState(title);
  const [saveError, setSaveError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const notifications = useNotifications();

  function toggle(key: Exclude<MenuKey, null>) {
    setOpenMenu((prev) => (prev === key ? null : key));
  }

  async function handleSiteTitleCommit(next: string) {
    const value = next.trim() || DEFAULT_SITE_TITLE;
    setEditingTitle(false);
    setTitle(value);
    setSaveError(null);
    const res = await fetch("/api/admin/site-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteTitle: value }),
    });
    if (!res.ok) setSaveError("저장에 실패했어요.");
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  }

  // 메뉴바에 보이는 이름은 지금 있는 위치를 나타낸다 — 예전 브레드크럼의 마지막 조각과 같다.
  const currentLocationLabel = crumbs && crumbs.length > 0 ? crumbs[crumbs.length - 1].label : title;

  return (
    // 스크롤해도 화면 맨 위에 붙어 있는 유리 느낌 메뉴바. 스티커·위젯(z값이 계속 커질 수 있음)보다 위에 온다.
    <div
      className="pa-header sticky top-0 flex h-[38px] items-center justify-between border-b px-2 sm:px-4"
      style={{
        zIndex: 1000,
        borderColor: "color-mix(in srgb, var(--pa-line) 70%, transparent)",
        boxShadow: "0 1px 12px rgba(0,0,0,0.05)",
        fontFamily: "var(--font-ui)",
      }}
    >
      {/* 유리 배경은 따로 깐 층에만 준다 — 메뉴바 자체에 backdrop-filter를 주면 드롭다운의 "바깥 누르면 닫기"
          막(position: fixed)이 화면 전체가 아니라 메뉴바 안에 갇혀서 바깥을 눌러도 안 닫힌다. */}
      <div
        aria-hidden
        className="pa-header-bg pointer-events-none absolute inset-0 -z-10"
        style={{
          background: "color-mix(in srgb, var(--pa-paper, #fff) 62%, transparent)",
          backdropFilter: "blur(16px) saturate(170%)",
          WebkitBackdropFilter: "blur(16px) saturate(170%)",
        }}
      />
      <div className="flex min-w-0 items-center">
        <Link
          href="/"
          aria-label="홈으로"
          title="홈으로"
          className="pa-header-home flex h-[36px] shrink-0 items-center px-2 text-base no-underline"
        >
          🦔
        </Link>

        <MenuButton
          label={<span className="inline-block max-w-[160px] truncate align-middle">{currentLocationLabel}</span>}
          isOpen={openMenu === "header"}
          onToggle={() => toggle("header")}
        >
          <div className="flex w-64 flex-col gap-2.5 p-3">
            <div className="flex items-center gap-1.5">
              {editingTitle ? (
                <input
                  ref={inputRef}
                  defaultValue={title}
                  autoFocus
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => handleSiteTitleCommit(draft)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                    else if (e.key === "Escape") {
                      setDraft(title);
                      setEditingTitle(false);
                    }
                  }}
                  className="h-7 w-full rounded border px-1.5 text-[13px]"
                  style={{ borderColor: "var(--pa-line)", color: "var(--pa-ink)", backgroundColor: "var(--pa-bg)" }}
                />
              ) : (
                <span className="text-[13px]" style={{ color: "var(--pa-ink)" }}>
                  {title}
                </span>
              )}
              {admin && !editingTitle && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft(title);
                    setEditingTitle(true);
                  }}
                  aria-label="사이트 이름 고치기"
                  title="사이트 이름 고치기"
                  className="shrink-0 text-xs opacity-30 hover:opacity-100"
                  style={{ color: "var(--pa-ink-faint)" }}
                >
                  ✎
                </button>
              )}
            </div>
            {saveError && <span className="text-xs text-red-500">{saveError}</span>}

            {crumbs && crumbs.length > 0 && (
              <div className="flex flex-col gap-1 border-t pt-2" style={{ borderColor: "var(--pa-line)" }}>
                {crumbs.map((c, i) =>
                  c.href ? (
                    <Link
                      key={i}
                      href={c.href}
                      className="truncate text-[12px] no-underline hover:underline"
                      style={{ color: "var(--pa-accent)" }}
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span key={i} className="truncate text-[12px]" style={{ color: "var(--pa-ink-muted)" }}>
                      {c.label}
                    </span>
                  ),
                )}
              </div>
            )}
          </div>
        </MenuButton>

        <MenuButton label="방명록" isOpen={openMenu === "guestbook"} onToggle={() => toggle("guestbook")}>
          <NavGuestbookMenu admin={admin} />
        </MenuButton>

        <MenuButton label="친구" isOpen={openMenu === "friends"} onToggle={() => toggle("friends")}>
          <FriendsMenu friendLinks={friendLinks} />
        </MenuButton>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <MenuButton
          align="right"
          ariaLabel={notifications.unreadCount > 0 ? `알림 (새 알림 ${notifications.unreadCount}개)` : "알림"}
          isOpen={openMenu === "notifications"}
          onToggle={() => {
            // 목록을 여는 순간 보이는 알림을 모두 읽음으로 바꾼다(새로 온 것엔 NEW 표시).
            if (openMenu !== "notifications") notifications.markAllRead();
            toggle("notifications");
          }}
          label={
            <span className="flex items-center gap-1.5" style={{ color: "var(--pa-ink-muted)" }}>
              <span className="relative flex items-center">
                <BellIcon />
                {notifications.unreadCount > 0 && (
                  <span
                    aria-hidden
                    className="absolute -top-0.5 -right-0.5 h-[7px] w-[7px] rounded-full"
                    style={{ backgroundColor: "#ef4444", boxShadow: "0 0 0 1.5px var(--pa-paper, #fff)" }}
                  />
                )}
              </span>
              {/* 안 읽은 알림 중 가장 최근 것의 내용 미리보기(음악 메뉴의 곡 제목처럼). 좁은 화면에서는 종만. */}
              {notifications.latestUnread && (
                <span className="hidden max-w-[140px] truncate text-[11px] sm:inline">
                  {notificationText(notifications.latestUnread)}
                </span>
              )}
            </span>
          }
        >
          <NotificationList items={notifications.items} freshIds={notifications.freshIds} />
        </MenuButton>
        <NavMusicMenu isOpen={openMenu === "music"} onToggle={() => toggle("music")} />
        {navAsciiArt && (
          <pre
            className="hidden whitespace-pre text-[9px] leading-[1.1] select-none md:block"
            style={{ color: "var(--pa-ink-faint)", fontFamily: "var(--font-mono, monospace)" }}
          >
            {navAsciiArt}
          </pre>
        )}
        {admin && (
          <MenuButton label="⚙" isOpen={openMenu === "settings"} onToggle={() => toggle("settings")} align="right">
            <div className="flex w-40 flex-col gap-1 p-1.5">
              <a
                href={themeHref}
                className="rounded px-2.5 py-2 text-[13px] no-underline hover:opacity-70"
                style={{ color: "var(--pa-ink)" }}
              >
                테마 편집
              </a>
              <a
                href={editHref}
                className="rounded px-2.5 py-2 text-[13px] no-underline hover:opacity-70"
                style={{ color: "var(--pa-ink)" }}
              >
                편집 모드
              </a>
              <a
                href="/edit/site-settings"
                className="rounded px-2.5 py-2 text-[13px] no-underline hover:opacity-70"
                style={{ color: "var(--pa-ink)" }}
              >
                사이트 설정
              </a>
              <div className="h-px" style={{ backgroundColor: "var(--pa-line)" }} />
              <button
                type="button"
                onClick={handleLogout}
                className="rounded px-2.5 py-2 text-left text-[13px]"
                style={{ color: "var(--pa-ink-muted)" }}
              >
                로그아웃 (방문자로 보기)
              </button>
            </div>
          </MenuButton>
        )}
      </div>
    </div>
  );
}
