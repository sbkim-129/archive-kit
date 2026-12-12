/**
 * HTML 블록은 완전 격리(sandbox="")라 안에서 스크립트로 높이를 잴 수 없다.
 * 그래서 동기화 때 대충 추정해 저장하고, 나중에 관리자 슬라이더로 다듬는다. (DEV-SPEC 4장)
 * 지금은 아주 단순한 휴리스틱: 줄 수 * 한 줄 높이 + 여백, 최소/최대 범위로 자른다.
 */
export function estimateHtmlHeight(html: string): number {
  const lineCount = html.split(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|\n/i).length;
  const estimated = lineCount * 28 + 80;
  return Math.min(Math.max(estimated, 200), 1600);
}
