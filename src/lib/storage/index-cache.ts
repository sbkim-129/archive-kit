import { cachedRead } from "@/lib/cache/data-cache";
import { INDEX_PATH } from "@/config/paths";
import { readJson } from "./data-store";
import type { IndexDocument } from "@/lib/notion/types";

export const INDEX_CACHE_TAG = "index";

/**
 * index.json(모든 페어·글 요약)은 동기화 때만 바뀌는데, 페이지를 그릴 때마다 R2에서 다시 읽으면
 * 보관함 읽기 횟수를 크게 갉아먹는다. 1시간 동안은 재사용하고, 동기화·글 복구가 끝나면
 * clearCache로 바로 새로고침한다. 화면에서는 페어 주소 이름까지 붙인 lib/site-index.ts의 readSiteIndex를 쓴다.
 */
export const readIndexCached = cachedRead(() => readJson<IndexDocument>(INDEX_PATH), "index-document", INDEX_CACHE_TAG);
