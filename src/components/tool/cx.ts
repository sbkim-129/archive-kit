/** class 이름 잇기. 빈 값(false·undefined·"")은 뺀다. */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** class 종류: 같은 종류를 className에서 따로 주면 부품의 기본값을 뺀다(둘 다 있으면 어느 쪽이 이길지 정해지지 않아서). */
const KINDS: RegExp[] = [
  /^(w-|flex-1$|flex-grow$|grow$)/, // 너비
  /^h-/, // 높이
  /^text-(xs|sm|base|lg|\d?xl|\[\d)/, // 글자 크기(text-[var(...)] 같은 색은 아님)
  /^(px-|p-)/, // 좌우 여백
];

/** defaults 중 className에 같은 종류가 없는 것만 돌려준다. 예: withDefaults("text-xs", ["h-9", "text-sm"]) → "h-9" */
export function withDefaults(className: string | undefined, defaults: string[]): string {
  const tokens = (className ?? "").split(/\s+/).filter(Boolean);
  return defaults
    .filter((d) => {
      const kind = KINDS.find((re) => re.test(d));
      return !kind || !tokens.some((t) => kind.test(t));
    })
    .join(" ");
}
