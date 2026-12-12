import { cachedRead } from "@/lib/cache/data-cache";
import { postPath } from "@/config/paths";
import { readJson } from "./data-store";
import type { PostDocument } from "@/lib/notion/types";

export const POST_DOC_CACHE_TAG = "post-docs";

/**
 * 글 본문(posts/{id}.json) 읽기 캐시. 글 상세를 열 때마다 R2를 읽지 않게 한다 — 본문은 동기화 때만
 * 바뀌므로, 동기화가 끝나면 이 태그를 비운다(run-sync). 1시간 안전망은 혹시 빠진 경우를 위한 것.
 * 공개 범위 검사는 여전히 페이지에서 index.json 기준으로 먼저 한다(이 캐시는 본문 내용만 들고 있다).
 */
export const readPostDocCached = cachedRead(
  (postId: string) => readJson<PostDocument>(postPath(postId)),
  "post-doc",
  POST_DOC_CACHE_TAG,
);
