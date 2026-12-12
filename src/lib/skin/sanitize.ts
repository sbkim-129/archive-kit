/** 스킨 코드 최대 길이(글자 수). 실수로 엄청 큰 걸 붙여넣어 페이지가 무거워지는 걸 막는다. */
export const SKIN_CSS_MAX_LENGTH = 200_000;

/**
 * 스킨 코드를 <style> 안에 그대로 넣어도 안전하게 만든다. CSS에는 "<"가 쓰일 일이 거의 없는데,
 * "</style>"이 들어오면 스타일 칸을 빠져나와 HTML(스크립트)이 될 수 있어서 "<"를 CSS 이스케이프(\3c)로 바꾼다.
 * 따옴표 안 글자(content: "<3")는 CSS가 다시 "<"로 읽어서 모양은 그대로다.
 */
export function safeSkinCss(css: string): string {
  return css.slice(0, SKIN_CSS_MAX_LENGTH).replace(/</g, "\\3c ");
}
