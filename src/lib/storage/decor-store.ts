import { getSupabase } from "./supabase";
import { withRetry } from "./retry";

/**
 * Supabase의 꾸미기 표(decor) 읽기·쓰기. 바깥에서는 lib/decor.ts의 함수(readLayoutDocument 등)만 쓴다.
 * scope는 home / pair / post / siteSettings / layoutTemplate / pairSlugs(+ 더 쓰지 않는 옛 viewPreset 사본), target_id는 페어·글의 노션 페이지 ID(홈·설정은 빈 값).
 * (예전엔 노션 꾸미기 DB의 코드 블록에 JSON으로 저장했다 — 2026-09 이사, DEV-SPEC 2장)
 */

const DECOR_TABLE = "decor";

export interface DecorRow {
  scope: string;
  target_id: string;
  name: string;
  data: unknown;
}

/** 저장된 줄이 없으면 null. */
export async function readDecorRow(scope: string, targetId: string): Promise<unknown> {
  return withRetry(async () => {
    const { data, error } = await getSupabase()
      .from(DECOR_TABLE)
      .select("data")
      .eq("scope", scope)
      .eq("target_id", targetId)
      .maybeSingle();
    if (error) throw new Error(`Supabase 꾸미기 읽기 실패: ${error.message}`);
    return data?.data ?? null;
  });
}

export async function writeDecorRow(row: DecorRow): Promise<void> {
  const { error } = await getSupabase()
    .from(DECOR_TABLE)
    .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: "scope,target_id" });
  if (error) throw new Error(`Supabase 꾸미기 저장 실패: ${error.message}`);
}

/** 매일 백업용: 저장된 꾸미기 줄 전부. */
export async function listAllDecorRows(): Promise<(DecorRow & { updated_at: string })[]> {
  const { data, error } = await getSupabase()
    .from(DECOR_TABLE)
    .select("scope, target_id, name, data, updated_at")
    .order("scope")
    .order("target_id");
  if (error) throw new Error(`Supabase 꾸미기 목록 읽기 실패: ${error.message}`);
  return data as (DecorRow & { updated_at: string })[];
}
