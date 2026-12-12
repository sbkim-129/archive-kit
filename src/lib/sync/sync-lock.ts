import { deleteLockRow, insertLockRow, readLockRow, takeOverLockRow } from "@/lib/storage/sync-lock-store";

/** 다른 동기화가 돌고 있어서 이번 동기화를 시작하지 않았다. */
export class SyncBusyError extends Error {
  constructor() {
    super("다른 동기화가 아직 진행 중이에요. 잠시 뒤에 다시 눌러 주세요.");
    this.name = "SyncBusyError";
  }
}

/**
 * 이만큼 지난 잠금은 끊긴 동기화가 남긴 것으로 보고 넘겨받는다. 동기화 한 번은 바깥 호출 예산 안에서 끝나서 길어야 몇 분이라
 * 넉넉히 두 배로 잡았다.
 */
export const SYNC_LOCK_STALE_MS = 10 * 60 * 1000;

/**
 * 동기화를 한 번에 하나만 돌린다(매일 예약 실행과 "지금 동기화"가 겹쳐도). 이미 돌고 있으면 SyncBusyError.
 * 잠금 표를 읽지 못하면(저장소 장애) 잠금 없이 그대로 돌린다 — 동기화가 아예 멈추는 것보다 낫고,
 * 동기화는 지우지 않고 덮어쓰기만 해서 겹쳐 돌아도 데이터가 사라지지는 않는다.
 */
export async function withSyncLock<T>(run: () => Promise<T>, now: () => Date = () => new Date()): Promise<T> {
  const token = crypto.randomUUID();
  const startedAt = now().toISOString();
  let acquired: boolean;
  try {
    acquired = await insertLockRow(token, startedAt);
    if (!acquired) {
      const held = await readLockRow();
      if (!held) {
        // 그사이 풀렸다 — 한 번 더 시도.
        acquired = await insertLockRow(token, startedAt);
      } else if (now().getTime() - Date.parse(held.startedAt) > SYNC_LOCK_STALE_MS) {
        acquired = await takeOverLockRow(held.token, token, startedAt);
      }
    }
  } catch (error) {
    console.warn("동기화 잠금을 확인하지 못해 잠금 없이 진행", error instanceof Error ? error.message : error);
    return run();
  }
  if (!acquired) throw new SyncBusyError();

  try {
    return await run();
  } finally {
    await deleteLockRow(token).catch((error) =>
      console.warn("동기화 잠금 풀기 실패(10분 뒤 다음 동기화가 넘겨받음)", error instanceof Error ? error.message : error),
    );
  }
}
