/**
 * 테마 글꼴 옵션. fonts.css의 @font-face 이름과 맞춘다. (DEV-SPEC 6장)
 * 을유1945는 제외. 슬롯은 제목/본문/손글씨 세 개이고 아무 폰트나 넣을 수 있다.
 */
export const THEME_FONTS = [
  { id: "suit", label: "SUIT", family: "'Suit', sans-serif" },
  { id: "gowun-batang", label: "고운바탕", family: "'Gowun Batang', serif" },
  { id: "gowun-dodum", label: "고운돋움", family: "'Gowun Dodum', sans-serif" },
  { id: "ridibatang", label: "리디바탕", family: "'Ridibatang', serif" },
  { id: "isyun", label: "이서윤체", family: "'IsYun', cursive" },
  { id: "mona12", label: "MONA12", family: "'Mona12', monospace" },
  { id: "sunggok-serif", label: "성곡 세리프", family: "'KookminUniversitySunggokSerif', serif" },
  { id: "hs-gliding-serif", label: "HS활공명조", family: "'HsGlidingSerif', serif" },
] as const;

export type ThemeFontId = (typeof THEME_FONTS)[number]["id"];

export function fontFamilyOf(id: string | undefined): string | undefined {
  return THEME_FONTS.find((f) => f.id === id)?.family;
}
