/**
 * 저장소(Supabase·R2) 읽기를 잠깐 실패해도 몇 번 다시 해 본다. 순간적인 네트워크 끊김 한 번 때문에
 * 페이지 전체가 오류 화면이 되는 걸 막는다. 쓰기에는 쓰지 않는다(두 번 저장될 수 있어서).
 */
export async function withRetry<T>(read: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await read();
    } catch (error) {
      lastError = error;
      if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** i));
    }
  }
  throw lastError;
}
