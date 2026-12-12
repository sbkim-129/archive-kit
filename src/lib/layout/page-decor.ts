import type { DecorCursor, PageDecor } from "@/lib/layout/types";
import { fileUrl } from "@/config/paths";

/**
 * 페이지 전체 장식에서 서버·브라우저 양쪽이 같이 쓰는 계산(커서 그림, 스크롤 막대 CSS).
 * 결과는 <style> 안에 들어가므로, 들어가는 값(색·경로)은 여기서 모양을 확인하고 넣는다.
 */

/** 이번 방문에 인트로를 이미 봤는지 기억하는 열쇠(sessionStorage, 탭을 닫으면 사라짐). */
export const INTRO_SEEN_KEY = "pa-intro-shown";
/** 테마 편집의 "실제 페이지" 미리보기가 편집 중인 장식을 보내올 때 쓰는 메시지. */
export const DECOR_PREVIEW_MESSAGE = "pa-decor-preview";
/** 미리보기 페이지가 메시지를 받을 준비가 됐다고 알리는 메시지. */
export const DECOR_READY_MESSAGE = "pa-decor-ready";

const HEX_COLOR = /^#[0-9a-f]{3,8}$/i;
/** 사진 저장소 경로(예: assets/library/....png)만 허용한다. */
const ASSET_PATH = /^[A-Za-z0-9/_.-]+$/;

export function safeColor(color: string | undefined, fallback: string): string {
  return color && HEX_COLOR.test(color) ? color : fallback;
}

function svgCursor(svg: string, x: number, y: number): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}`;
}

/** 32px 커서 그림들. 테마 포인트 색으로 칠하고 흰 테두리를 둘러 어느 배경에서도 보이게 한다. */
function cursorValue(kind: DecorCursor, color: string, imagePath: string | undefined): string | null {
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">`;
  const paint = `fill="${color}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"`;
  switch (kind) {
    case "arrow":
      return svgCursor(
        `${open}<path d="M4 3 L4 25 L10 19.5 L14 28 L18 26.2 L14 17.8 L22 17.8 Z" ${paint}/></svg>`,
        4,
        3,
      );
    case "heart":
      return svgCursor(
        `${open}<path d="M16 27s-11-6.8-11-14.2A5.8 5.8 0 0 1 16 9.6a5.8 5.8 0 0 1 11 3.2C27 20.2 16 27 16 27z" ${paint}/></svg>`,
        16,
        14,
      );
    case "star":
      return svgCursor(
        `${open}<path d="M16 3l3.8 8.2 8.9 1-6.6 6.1 1.8 8.8L16 22.6l-7.9 4.5 1.8-8.8-6.6-6.1 8.9-1z" ${paint}/></svg>`,
        16,
        16,
      );
    case "sparkle":
      return svgCursor(
        `${open}<path d="M16 2c1.2 7.4 6.6 12.8 14 14-7.4 1.2-12.8 6.6-14 14-1.2-7.4-6.6-12.8-14-14 7.4-1.2 12.8-6.6 14-14z" ${paint}/></svg>`,
        16,
        16,
      );
    case "dot":
      return svgCursor(
        `${open}<circle cx="16" cy="16" r="10" fill="none" stroke="${color}" stroke-opacity="0.45" stroke-width="2"/><circle cx="16" cy="16" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.4"/></svg>`,
        16,
        16,
      );
    case "image":
      return imagePath && ASSET_PATH.test(imagePath) ? `url("${fileUrl(imagePath)}") 0 0` : null;
    default:
      return null;
  }
}

/**
 * 장식 중 CSS로 붙여야 하는 것(커서·스크롤 막대)을 한 덩어리로 만든다. 없으면 빈 문자열.
 * 커서는 링크·버튼 위에서도 같은 그림을 쓰고, 글 입력칸은 원래 커서를 둔다.
 */
export function decorCss(decor: PageDecor | undefined, accent: string): string {
  if (!decor) return "";
  const color = safeColor(accent, "#6B5BA6");
  const rules: string[] = [];
  const cursor = decor.cursor ? cursorValue(decor.cursor, color, decor.cursorImagePath) : null;
  if (cursor) {
    rules.push(
      `.pa-page, .pa-page :is(div, span, p, img, h1, h2, h3, li) { cursor: ${cursor}, auto; }`,
      `.pa-page :is(a, button, [role="tab"], summary, label, select) { cursor: ${cursor}, pointer; }`,
    );
  }
  if (decor.scrollbar === "accent" || decor.scrollbar === "thin") {
    rules.push(
      `html { scrollbar-color: ${color} transparent;${decor.scrollbar === "thin" ? " scrollbar-width: thin;" : ""} }`,
    );
  }
  return rules.join("\n");
}

/** 덮개·커서용으로 올린 이미지 주소. 경로 모양이 이상하면 null. */
export function assetUrl(path: string | undefined): string | null {
  return path && ASSET_PATH.test(path) ? fileUrl(path) : null;
}
