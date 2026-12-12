import { revalidatePath } from "next/cache";

/**
 * 미리 만들어 둔 방문자 페이지(홈·페어·글)를 전부 "낡음"으로 표시한다.
 * 다음 방문 때 새 내용으로 다시 만들어진다. 동기화, 꾸미기 저장, 숨김 글 복구 뒤에 부른다.
 * 페이지 수가 적은 개인 사이트라 어느 페이지가 바뀌었는지 따지지 않고 한꺼번에 새로 만든다.
 */
export function refreshPublicPages() {
  revalidatePath("/", "layout");
}
