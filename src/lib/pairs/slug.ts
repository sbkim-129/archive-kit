/**
 * 페어 주소 이름(예: /pairs/denz). 사이트 편집 화면에서 정하고 꾸미기 저장소(decor "pairSlugs")에 둔다 — 노션·동기화와 상관없다.
 * 영문 소문자·숫자·-만, 2~40자. 노션 ID처럼 생긴 값은 받지 않는다(원래 ID 주소와 헷갈리지 않게). 원래 ID 주소도 계속 열린다.
 */

export const PAIR_SLUG_MAX = 40;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 입력을 주소 이름 모양으로 다듬는다(대문자 → 소문자, 빈칸 → -). 검사는 pairSlugError가 한다. */
export function tidyPairSlug(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, "-");
}

/** 쓸 수 없는 주소 이름이면 이유(쉬운 말), 괜찮으면 null. slugs: 지금 저장된 {페어 ID: 주소 이름}. */
export function pairSlugError(slug: string, pairId: string, slugs: Record<string, string>): string | null {
  if (slug.length < 2 || slug.length > PAIR_SLUG_MAX) return `주소 이름은 2~${PAIR_SLUG_MAX}자로 적어 주세요.`;
  if (!SLUG_PATTERN.test(slug)) return "영문 소문자·숫자·-만 쓸 수 있어요(-는 맨 앞·뒤나 두 번 연속은 안 돼요).";
  if (/^[0-9a-f]{32}$/.test(slug.replace(/-/g, ""))) return "노션 ID처럼 생긴 이름은 쓸 수 없어요.";
  const taken = Object.entries(slugs).find(([id, s]) => s === slug && id !== pairId);
  if (taken) return "다른 페어가 이미 쓰고 있는 이름이에요.";
  return null;
}

/** 페어 페이지 주소. 주소 이름이 있으면 그것, 없으면 노션 ID. */
export function pairHref(pair: { id: string; slug?: string }): string {
  return `/pairs/${pair.slug || pair.id}`;
}
