import { revalidateTag, unstable_cache } from "next/cache";

/**
 * 서버 데이터 캐시(지금은 Next.js의 unstable_cache·revalidateTag). 캐시를 쓰는 코드는 이 두 함수만 부른다 —
 * 호스팅을 옮기거나 Next.js 캐시 방식이 바뀌면 이 파일만 고친다(리팩토링 R6-라, ARCHITECTURE 7장).
 */

/**
 * 저장소에서 읽는 함수를 감싸, 결과를 서버에 두고 재사용한다. 같은 인자면 저장소를 다시 부르지 않는다.
 * key는 캐시 이름(겹치면 안 됨), tag로 한꺼번에 비운다(clearCache). maxAgeSeconds는 혹시 비우기가 빠졌을 때의 안전망.
 */
export function cachedRead<Args extends unknown[], Result>(
  read: (...args: Args) => Promise<Result>,
  key: string,
  tag: string,
  maxAgeSeconds = 3600,
): (...args: Args) => Promise<Result> {
  return unstable_cache(read, [key], { revalidate: maxAgeSeconds, tags: [tag] });
}

/** 그 태그가 붙은 캐시를 바로 비운다(다음 읽기 때 저장소에서 새로 읽는다). */
export function clearCache(tag: string): void {
  revalidateTag(tag, { expire: 0 });
}
