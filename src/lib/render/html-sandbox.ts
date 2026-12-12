/**
 * HTML을 완전 격리해서 그릴 때 쓰는 CSP. 스크립트는 sandbox 속성이 비어 있어서 애초에 막힌다. (DEV-SPEC 4장)
 * 웹폰트(구글 폰트 등)는 <link>로 불러오는 스타일시트와 실제 폰트 파일이 서로 다른 곳(https)에서
 * 오는 경우가 많아서, style-src·font-src 둘 다 https를 허용해야 실제로 보인다.
 */
export const HTML_SANDBOX_CSP =
  "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline' https:; font-src * data:";

/**
 * 코드(HTML) 위젯용 CSP: 위와 같고, 이미지만 https 링크(구글 드라이브 등 외부 사진)도 허용한다.
 * 사용자가 직접 붙여넣는 꾸미기용 HTML이라 사진을 링크로 넣을 수 있어야 해서다. 스크립트는 여전히 전부 막힌다.
 * (글 본문 HTML 블록은 동기화 때 사진을 저장소로 복사하므로 위의 엄격한 CSP를 그대로 쓴다.)
 */
export const HTML_WIDGET_CSP =
  "default-src 'none'; img-src 'self' data: https:; style-src 'unsafe-inline' https:; font-src * data:";

/**
 * iframe의 srcDoc으로 넣을 완전한 HTML 문서를 만든다. allowRemoteImages면 https 이미지도 보인다.
 * bleed(px)를 주면 문서 둘레에 그만큼 여백을 둔다 — iframe을 사방으로 그만큼 크게 그려도 내용은 원래 자리에 오고,
 * 그림자처럼 상자 밖으로 번지는 장식이 그 여백에 그려져 잘리지 않는다.
 */
export function buildSandboxedHtmlDoc(
  html: string,
  options: { allowRemoteImages?: boolean; bleed?: number } = {},
): string {
  const csp = options.allowRemoteImages ? HTML_WIDGET_CSP : HTML_SANDBOX_CSP;
  const bleedStyle = options.bleed ? `<style>html{padding:${options.bleed}px}</style>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">${bleedStyle}</head><body>${html}</body></html>`;
}
