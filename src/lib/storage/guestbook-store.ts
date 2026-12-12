import type { GuestbookEntry } from "@/lib/guestbook/types";
import { getSupabase } from "./supabase";

/**
 * Supabase의 방명록 표(guestbook) 읽기·쓰기. 바깥에서는 lib/guestbook/store.ts의 함수만 쓴다.
 * 한 줄에 글 하나씩 쌓는다. (예전엔 Blob의 JSON 파일 하나를 통째로 읽고 다시 올려서, 두 사람이 거의 동시에 남기면
 * 한쪽 글이 사라질 수 있었다 — 2026-09 이사)
 */
const TABLE = "guestbook";

interface GuestbookRow {
  id: string;
  name: string;
  message: string;
  created_at: string;
  hidden: boolean;
}

function toEntry(row: GuestbookRow): GuestbookEntry {
  return {
    id: row.id,
    name: row.name,
    message: row.message,
    createdAt: row.created_at,
    ...(row.hidden ? { hidden: true } : {}),
  };
}

/** 최근 것부터 전부. */
export async function listGuestbookRows(): Promise<GuestbookEntry[]> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("id, name, message, created_at, hidden")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`방명록 읽기 실패: ${error.message}`);
  return (data as GuestbookRow[]).map(toEntry);
}

export async function insertGuestbookRow(entry: GuestbookEntry): Promise<void> {
  const { error } = await getSupabase().from(TABLE).insert({
    id: entry.id,
    name: entry.name,
    message: entry.message,
    created_at: entry.createdAt,
    hidden: entry.hidden ?? false,
  });
  if (error) throw new Error(`방명록 저장 실패: ${error.message}`);
}

export async function deleteGuestbookRow(id: string): Promise<void> {
  const { error } = await getSupabase().from(TABLE).delete().eq("id", id);
  if (error) throw new Error(`방명록 삭제 실패: ${error.message}`);
}
