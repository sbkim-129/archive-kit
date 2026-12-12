import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { readLayoutTemplates, writeLayoutTemplates } from "@/lib/decor";
import { validTemplates } from "@/lib/layout/my-templates";

/** "내 템플릿"(직접 짠 칸 모양) 목록 읽기·저장. 관리자만. */
export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  return NextResponse.json({ templates: await readLayoutTemplates() });
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const templates = validTemplates(body?.templates);
  if (!templates) {
    return NextResponse.json({ error: "요청이 올바르지 않습니다." }, { status: 400 });
  }
  try {
    await writeLayoutTemplates(templates);
    return NextResponse.json({ ok: true, templates });
  } catch (error) {
    console.error("내 템플릿 저장 실패", error);
    const message = error instanceof Error ? error.message : "알 수 없는 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
