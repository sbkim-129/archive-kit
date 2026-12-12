import { NextResponse } from "next/server";
import { runSync } from "@/lib/sync/run-sync";
import { SyncBusyError } from "@/lib/sync/sync-lock";
import { isScheduledRequest } from "@/lib/hosting/cron";

/** 클라우드플레어 Cron이 6시간마다 worker.ts를 거쳐 호출한다. CRON_SECRET으로 보호. (DEV-SPEC 1·3장)
 *  한 번에 다 못 하면(stats.remaining > 0) 다음 예약 실행이 이어서 한다. */
export async function GET(request: Request) {
  if (!isScheduledRequest(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const stats = await runSync();
    return NextResponse.json({ ok: true, stats });
  } catch (error) {
    // 다른 동기화가 돌고 있으면 이번 것은 시작하지 않았다(실패가 아니라 "이미 하는 중").
    if (error instanceof SyncBusyError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 409 });
    }
    console.error("크론 동기화 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
