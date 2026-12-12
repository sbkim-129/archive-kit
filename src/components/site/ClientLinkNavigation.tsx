"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * 사이트 안 링크를 눌렀을 때 페이지를 통째로 새로 불러오지 않고 화면만 바꾼다(클라이언트 이동).
 * 위젯·글 목록·이전/다음 글 등은 평범한 <a href>라서, 그대로 두면 누를 때마다 전체 새로고침이 돼
 * 루트 레이아웃의 네비게이션 뮤직 플레이어까지 사라지고 음악이 끊긴다. 링크마다 바꾸는 대신
 * 여기서 한 번에 가로챈다 — 나중에 새로 생기는 링크(위젯에 직접 넣는 링크 등)도 자동으로 적용된다.
 *
 * 그대로 두는 경우: 새 탭(target, Ctrl/⌘/Shift/Alt+클릭, 가운데 클릭), 다운로드, 다른 사이트,
 * 파일·API 주소(/api/...), 같은 페이지 안 이동(#), 이미 다른 코드가 처리한 클릭(next/link 등).
 */
export function ClientLinkNavigation() {
  const router = useRouter();

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target instanceof Element ? e.target.closest("a") : null;
      if (!anchor || !anchor.href) return;
      if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;

      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      e.preventDefault();
      router.push(url.pathname + url.search + url.hash);
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [router]);

  return null;
}
