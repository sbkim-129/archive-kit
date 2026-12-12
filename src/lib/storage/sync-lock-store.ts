import { getSupabase } from "./supabase";

/**
 * 동기화 잠금 한 줄(Supabase app_meta 표, key = "sync_lock"). 바깥에서는 lib/sync/sync-lock.ts만 쓴다.
 * 표의 key가 기본 키라서 "넣기"가 곧 "잠그기"다 — 두 동기화가 동시에 넣으려 해도 한쪽만 성공한다.
 */
const TABLE = "app_meta";
const KEY = "sync_lock";
/** Postgres "이미 같은 키가 있음" 오류 번호. */
const UNIQUE_VIOLATION = "23505";

export interface LockRow {
  token: string;
  startedAt: string;
}

/** 잠금 줄을 넣는다. 이미 있으면 false. */
export async function insertLockRow(token: string, startedAt: string): Promise<boolean> {
  const { error } = await getSupabase()
    .from(TABLE)
    .insert({ key: KEY, value: { token, startedAt }, updated_at: startedAt });
  if (!error) return true;
  if (error.code === UNIQUE_VIOLATION) return false;
  throw new Error(`동기화 잠금 저장 실패: ${error.message}`);
}

export async function readLockRow(): Promise<LockRow | null> {
  const { data, error } = await getSupabase().from(TABLE).select("value").eq("key", KEY).maybeSingle();
  if (error) throw new Error(`동기화 잠금 읽기 실패: ${error.message}`);
  const value = data?.value as Partial<LockRow> | undefined;
  return value?.token && value.startedAt ? { token: value.token, startedAt: value.startedAt } : null;
}

/** 오래된 잠금을 넘겨받는다. 그사이 다른 동기화가 먼저 넘겨받았으면(토큰이 바뀌었으면) false. */
export async function takeOverLockRow(oldToken: string, token: string, startedAt: string): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .update({ value: { token, startedAt }, updated_at: startedAt })
    .eq("key", KEY)
    .eq("value->>token", oldToken)
    .select("key");
  if (error) throw new Error(`동기화 잠금 넘겨받기 실패: ${error.message}`);
  return (data ?? []).length > 0;
}

/** 내 잠금이면 푼다(다른 동기화가 넘겨받은 잠금은 건드리지 않는다). */
export async function deleteLockRow(token: string): Promise<void> {
  const { error } = await getSupabase().from(TABLE).delete().eq("key", KEY).eq("value->>token", token);
  if (error) throw new Error(`동기화 잠금 풀기 실패: ${error.message}`);
}
