/**
 * items를 최대 limit개씩 동시에 처리한다. 결과는 items 순서 그대로. 하나라도 실패하면 그 오류로 끝난다
 * (이미 시작한 것은 끝까지 돈다 — 중간에 끊으면 저장이 반쯤 된 채로 남을 수 있어서).
 */
export async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  let failure: { error: unknown } | null = null;
  async function worker() {
    while (next < items.length && !failure) {
      const i = next++;
      try {
        results[i] = await fn(items[i], i);
      } catch (error) {
        failure ??= { error };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  if (failure) throw (failure as { error: unknown }).error;
  return results;
}
