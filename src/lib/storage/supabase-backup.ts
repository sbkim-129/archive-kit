import type { GuestbookEntry } from "@/lib/guestbook/types";
import { listAllDecorRows } from "./decor-store";
import { listGuestbookRows } from "./guestbook-store";

export interface SupabaseBackup {
  decor: Awaited<ReturnType<typeof listAllDecorRows>>;
  guestbook: GuestbookEntry[];
}

/**
 * 매일 백업 파일에 함께 담을 Supabase 내용(꾸미기·방명록).
 * Supabase 무료 플랜은 백업 파일을 내려받을 수 없어서 우리 쪽 백업에 직접 담는다.
 * 매일 한 번 이렇게 읽는 것 자체가 "7일 동안 안 쓰면 일시정지" 규칙도 피하게 해준다.
 *
 * 읽다가 실패하면 동기화 전체를 멈추지 않고 오류 문구만 돌려준다
 * (노션 쪽 백업은 그대로 남아야 하니까).
 */
export async function readSupabaseBackup(): Promise<SupabaseBackup | { error: string }> {
  try {
    const [decor, guestbook] = await Promise.all([listAllDecorRows(), listGuestbookRows()]);
    return { decor, guestbook };
  } catch (error) {
    console.error("Supabase 백업 읽기 실패", error);
    return { error: error instanceof Error ? error.message : "알 수 없는 오류" };
  }
}
