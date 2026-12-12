import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { addGuestbookEntry, readGuestbook, removeGuestbookEntry, sanitizeGuestbookInput } from "@/lib/guestbook/store";
import { clientKey, countRecent, recordHit } from "@/lib/storage/rate-limit";

/** 도배 막기: 같은 곳에서 1분에 1번, 하루 20번까지. */
const GUESTBOOK_BUCKET = "guestbook";
const PER_MINUTE = 1;
const PER_DAY = 20;

/** 누구나 읽을 수 있다. 방명록은 원래 공개로 보여주는 게 목적이라서. */
export async function GET() {
  const entries = await readGuestbook();
  return NextResponse.json({ entries });
}

/** 누구나 남길 수 있다. 로그인 없는 공개 방명록. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const clean = sanitizeGuestbookInput(body?.name, body?.message);
  if (!clean) {
    return NextResponse.json({ error: "이름과 메시지를 입력해주세요." }, { status: 400 });
  }

  // 사람 눈에 안 보이는 함정 칸(website)이 채워져 있으면 자동 프로그램 — 저장하지 않고 성공한 척만 한다.
  if (typeof body?.website === "string" && body.website.trim()) {
    return NextResponse.json({
      entry: { id: crypto.randomUUID(), name: clean.name, message: clean.message, createdAt: new Date().toISOString() },
    });
  }

  const key = clientKey(request);
  if ((await countRecent(GUESTBOOK_BUCKET, key, 60_000)) >= PER_MINUTE) {
    return NextResponse.json({ error: "조금 전에 남기셨어요. 1분 뒤에 다시 남겨 주세요." }, { status: 429 });
  }
  if ((await countRecent(GUESTBOOK_BUCKET, key, 86_400_000)) >= PER_DAY) {
    return NextResponse.json({ error: "오늘은 더 남길 수 없어요. 내일 다시 남겨 주세요." }, { status: 429 });
  }

  try {
    const entry = await addGuestbookEntry(clean.name, clean.message);
    await recordHit(GUESTBOOK_BUCKET, key);
    return NextResponse.json({ entry });
  } catch (error) {
    console.error("방명록 저장 실패", error);
    return NextResponse.json({ error: "저장에 실패했어요." }, { status: 500 });
  }
}

/** 관리자만 지울 수 있다. */
export async function DELETE(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id가 필요합니다." }, { status: 400 });
  }

  await removeGuestbookEntry(id);
  return NextResponse.json({ ok: true });
}
