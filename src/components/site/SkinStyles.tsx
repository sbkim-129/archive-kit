import { safeSkinCss } from "@/lib/skin/sanitize";
import { SkinSafeMode } from "./SkinSafeMode";

/**
 * 테마의 "커스텀 CSS"(관리자가 직접 넣은 스킨 코드)를 읽는 면(홈·페어·글)에 붙인다. 글은 페어 테마의 CSS 뒤에 글 것이 덧붙는다.
 * 편집 화면에는 붙이지 않는다 — 스킨이 잘못돼도 테마 편집 화면에서 언제든 고칠 수 있게.
 * 주소 끝에 ?noskin을 붙이면 스킨을 끈 채로 볼 수 있다(SkinSafeMode).
 */
export function SkinStyles({ css }: { css?: string }) {
  if (!css?.trim()) return null;
  return (
    <>
      <style data-pa-skin="" dangerouslySetInnerHTML={{ __html: safeSkinCss(css) }} />
      <SkinSafeMode />
    </>
  );
}
