import type { PageDecor as PageDecorSetting } from "@/lib/layout/types";
import { PageDecorLayer } from "./PageDecorLayer";
import { INTRO_SEEN_KEY } from "@/lib/layout/page-decor";

/**
 * 이번 방문에 인트로를 이미 봤으면, 서버가 그려 둔 인트로 덮개를 화면에 그리기 전에 숨기는 짧은 스크립트.
 * (React가 화면을 넘겨받기 전이라 이게 없으면 다른 페이지로 들어올 때마다 덮개가 잠깐 번쩍인다.)
 */
const HIDE_SEEN_INTRO = `try{if(location.search.indexOf("noskin=preview")<0&&sessionStorage.getItem(${JSON.stringify(
  INTRO_SEEN_KEY,
)})){var e=document.getElementById("pa-intro");if(e)e.setAttribute("data-seen","")}}catch(e){}`;

/** 읽는 면(홈·페어·글)의 페이지 전체 장식. 테마의 decor를 그대로 넘긴다. */
export function PageDecor({
  decor,
  accent,
  siteTitle,
}: {
  decor: PageDecorSetting | undefined;
  accent: string;
  siteTitle: string;
}) {
  return (
    <>
      <PageDecorLayer decor={decor} accent={accent} siteTitle={siteTitle} />
      {decor?.intro && decor.intro !== "none" && <script dangerouslySetInnerHTML={{ __html: HIDE_SEEN_INTRO }} />}
    </>
  );
}
