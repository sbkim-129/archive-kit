import { createHash } from "node:crypto";
import { getSupabase } from "./supabase";

/**
 * 횟수 제한(로그인 실패·방명록 도배 막기). Supabase rate_limit 표에 "언제 누가" 한 줄씩 남기고 세어 본다.
 * 서버가 여러 대라 메모리에 세면 안 맞아서 저장소를 쓴다. 저장소에 문제가 생기면 막지 않고 통과시킨다
 * (관리자가 엉뚱하게 잠기는 것보다 낫다). (supabase/schema.sql 참고)
 */
const TABLE = "rate_limit";
const DAY_MS = 86_400_000;

/**
 * 요청 보낸 곳을 알아보는 열쇠. IP를 그대로 저장하지 않고 비밀값과 섞은 해시만 쓴다(개인정보 최소화).
 * 클라우드플레어는 cf-connecting-ip를 실제 접속 주소로 채워서 방문자가 바꿀 수 없다. x-forwarded-for는 방문자가
 * 보낸 값이 앞에 남을 수 있어서(그러면 횟수 제한을 피해 간다) 쓰지 않는다.
 */
export function clientKey(request: Request): string {
  const ip = request.headers.get("cf-connecting-ip")?.trim() || "unknown";
  return createHash("sha256")
    .update(`${process.env.SESSION_SECRET ?? ""}:${ip}`)
    .digest("base64url")
    .slice(0, 32);
}

/** windowMs 안에 이 열쇠로 남은 기록 수. */
export async function countRecent(bucket: string, key: string, windowMs: number): Promise<number> {
  try {
    const since = new Date(Date.now() - windowMs).toISOString();
    const { count, error } = await getSupabase()
      .from(TABLE)
      .select("id", { count: "exact", head: true })
      .eq("bucket", bucket)
      .eq("key", key)
      .gte("created_at", since);
    if (error) throw error;
    return count ?? 0;
  } catch (error) {
    console.error("횟수 제한 확인 실패(통과시킴)", error instanceof Error ? error.message : error);
    return 0;
  }
}

/** 한 번 기록한다. 하루 지난 같은 종류 기록은 이때 같이 지운다. */
export async function recordHit(bucket: string, key: string): Promise<void> {
  try {
    const db = getSupabase();
    const { error } = await db.from(TABLE).insert({ bucket, key });
    if (error) throw error;
    await db
      .from(TABLE)
      .delete()
      .eq("bucket", bucket)
      .lt("created_at", new Date(Date.now() - DAY_MS).toISOString());
  } catch (error) {
    console.error("횟수 기록 실패", error instanceof Error ? error.message : error);
  }
}

/** 이 열쇠의 기록을 지운다(로그인 성공 시 실패 횟수 초기화). */
export async function clearHits(bucket: string, key: string): Promise<void> {
  try {
    const { error } = await getSupabase().from(TABLE).delete().eq("bucket", bucket).eq("key", key);
    if (error) throw error;
  } catch (error) {
    console.error("횟수 초기화 실패", error instanceof Error ? error.message : error);
  }
}
