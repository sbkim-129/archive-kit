import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

/**
 * 클라우드플레어용 Next.js 설정(OpenNext).
 * - 미리 만들어 둔 방문자 페이지·서버 캐시(lib/cache)는 R2(NEXT_INC_CACHE_R2_BUCKET)에 둔다.
 * - "이 캐시는 낡았음" 표시(동기화·꾸미기 저장 뒤 revalidatePath·revalidateTag)는 D1(NEXT_TAG_CACHE_D1)에 둔다.
 *   표는 `npm run deploy`가 알아서 만든다.
 * - 낡은 페이지 다시 만들기는 같은 요청 안에서 한다(memory queue) — 방문자가 적은 개인 사이트라 충분하다.
 */
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
});
