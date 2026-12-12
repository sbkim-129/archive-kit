import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { runSync } from "@/lib/sync/run-sync";
import { SyncBusyError } from "@/lib/sync/sync-lock";

export async function POST() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const stats = await runSync();
    return NextResponse.json({ ok: true, stats });
  } catch (error) {
    // 다른 동기화가 돌고 있으면 이번 것은 시작하지 않았다(실패가 아니라 "이미 하는 중").
    if (error instanceof SyncBusyError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 409 });
    }
    console.error("동기화 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
