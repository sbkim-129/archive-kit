import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/auth/guard";
import { ASSET_LIBRARY_PREFIX, assetLibraryPath, fileUrl } from "@/config/paths";
import { listAssetFolder, removeAsset, saveAsset } from "@/lib/storage/assets";
import { extFromContentType, guessExtFromUrl } from "@/lib/sync/asset-utils";

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const files = await listAssetFolder(ASSET_LIBRARY_PREFIX);
  const assets = files.map((b) => ({
    pathname: b.pathname,
    url: fileUrl(b.pathname),
    size: b.size,
    uploadedAt: b.uploadedAt,
  }));

  return NextResponse.json({ assets });
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "이미지 파일만 올릴 수 있어요." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = guessExtFromUrl(file.name) ?? extFromContentType(file.type);
  const pathname = assetLibraryPath(crypto.randomUUID(), ext);
  const result = await saveAsset(pathname, buffer, file.type);

  return NextResponse.json({ pathname: result.pathname, url: fileUrl(result.pathname) });
}

export async function DELETE(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const url = new URL(request.url);
  const pathname = url.searchParams.get("pathname");
  if (!pathname || !pathname.startsWith(ASSET_LIBRARY_PREFIX)) {
    return NextResponse.json({ error: "pathname이 올바르지 않습니다." }, { status: 400 });
  }

  await removeAsset(pathname);
  return NextResponse.json({ ok: true });
}
