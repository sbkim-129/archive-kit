import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ row: null as null | { token: string; startedAt: string }, broken: false }));

vi.mock("@/lib/storage/sync-lock-store", () => ({
  insertLockRow: vi.fn(async (token: string, startedAt: string) => {
    if (store.broken) throw new Error("저장소 장애");
    if (store.row) return false;
    store.row = { token, startedAt };
    return true;
  }),
  readLockRow: vi.fn(async () => store.row),
  takeOverLockRow: vi.fn(async (oldToken: string, token: string, startedAt: string) => {
    if (store.row?.token !== oldToken) return false;
    store.row = { token, startedAt };
    return true;
  }),
  deleteLockRow: vi.fn(async (token: string) => {
    if (store.row?.token === token) store.row = null;
  }),
}));

const { withSyncLock, SyncBusyError, SYNC_LOCK_STALE_MS } = await import("./sync-lock");

beforeEach(() => {
  store.row = null;
  store.broken = false;
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("동기화 잠금", () => {
  it("돌고 있는 동안 두 번째 동기화는 시작하지 않고, 끝나면 잠금이 풀린다", async () => {
    let release!: () => void;
    const first = withSyncLock(() => new Promise<string>((r) => (release = () => r("첫째"))));
    await Promise.resolve();
    await expect(withSyncLock(async () => "둘째")).rejects.toBeInstanceOf(SyncBusyError);
    release();
    expect(await first).toBe("첫째");
    expect(store.row).toBeNull();
    expect(await withSyncLock(async () => "셋째")).toBe("셋째");
  });

  it("동기화가 실패해도 잠금은 풀린다", async () => {
    await expect(withSyncLock(async () => Promise.reject(new Error("노션 오류")))).rejects.toThrow("노션 오류");
    expect(store.row).toBeNull();
  });

  it("10분 넘게 남아 있는 잠금(끊긴 동기화)은 넘겨받는다", async () => {
    const now = new Date("2026-11-27T10:00:00Z");
    store.row = { token: "old", startedAt: new Date(now.getTime() - SYNC_LOCK_STALE_MS - 1000).toISOString() };
    expect(await withSyncLock(async () => "돌았음", () => now)).toBe("돌았음");
    expect(store.row).toBeNull();
  });

  it("10분이 안 된 잠금은 그대로 두고 멈춘다", async () => {
    const now = new Date("2026-11-27T10:00:00Z");
    store.row = { token: "busy", startedAt: new Date(now.getTime() - 60_000).toISOString() };
    await expect(withSyncLock(async () => "돌았음", () => now)).rejects.toBeInstanceOf(SyncBusyError);
    expect(store.row?.token).toBe("busy");
  });

  it("잠금 표를 못 읽으면 잠금 없이 그대로 돌린다", async () => {
    store.broken = true;
    expect(await withSyncLock(async () => "돌았음")).toBe("돌았음");
  });
});
