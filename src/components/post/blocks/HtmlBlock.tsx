import type { HtmlContent } from "@/lib/render/block-content";
import type { HtmlBlockSetting } from "@/lib/layout/types";
import { estimateHtmlHeight } from "@/lib/render/html-height";
import { buildSandboxedHtmlDoc } from "@/lib/render/html-sandbox";

/**
 * HTML 블록은 완전 격리. sandbox 속성값을 비워서 스크립트를 포함해 전부 막는다. (DEV-SPEC 4장)
 * 이미지·웹폰트는 동기화 때 이미 /api/file 경로로 치환돼 있다.
 * 높이는 저장값(관리자 슬라이더)이 있으면 그 값을, 없으면 자동 추정값을 쓴다. 데스크톱·모바일 따로.
 */
export function HtmlBlock({ content, heightSetting }: { content: HtmlContent; heightSetting?: HtmlBlockSetting }) {
  const estimated = estimateHtmlHeight(content.html);
  const desktopHeight = heightSetting?.heightDesktop ?? estimated;
  const mobileHeight = heightSetting?.heightMobile ?? desktopHeight;
  const doc = buildSandboxedHtmlDoc(content.html);

  return (
    <iframe
      sandbox=""
      srcDoc={doc}
      className="pa-html-block"
      style={
        {
          width: "100%",
          border: "none",
          display: "block",
          "--pa-html-h-desktop": `${desktopHeight}px`,
          "--pa-html-h-mobile": `${mobileHeight}px`,
        } as React.CSSProperties
      }
      title="삽입된 HTML"
    />
  );
}
