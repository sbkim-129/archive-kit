import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { readLayoutDocument, writeLayoutDocument } from "@/lib/decor";
import type { LayoutScope } from "@/lib/layout/types";
import { validateLayoutDocument } from "@/lib/layout/document";

function isScope(value: unknown): value is LayoutScope {
  return value === "home" || value === "pair" || value === "post";
}

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const url = new URL(request.url);
  const scope = url.searchParams.get("scope");
  const targetId = url.searchParams.get("targetId") ?? "";

  if (!isScope(scope)) {
    return NextResponse.json({ error: "scope가 올바르지 않습니다." }, { status: 400 });
  }

  const doc = await readLayoutDocument(scope, targetId);
  return NextResponse.json({ doc });
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const { scope, targetId, name, doc } = body ?? {};

  if (!isScope(scope) || typeof name !== "string" || !doc) {
    return NextResponse.json({ error: "요청이 올바르지 않습니다." }, { status: 400 });
  }
  // 이상한 모양이 저장되지 않게 검사하고 버전을 붙인다(lib/layout/document.ts).
  const checked = validateLayoutDocument(doc);
  if (!checked.ok) {
    return NextResponse.json({ error: `저장하지 않았어요: ${checked.error}` }, { status: 400 });
  }

  try {
    await writeLayoutDocument(scope, targetId ?? "", name, checked.doc);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("꾸미기 저장 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
