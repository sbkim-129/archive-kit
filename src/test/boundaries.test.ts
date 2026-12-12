import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { fileUrl } from "@/config/paths";

/** src 안의 .ts/.tsx 파일(테스트 제외) — 저장소 기준 경로와 내용. */
function sources(dir = join(process.cwd(), "src")): { path: string; text: string }[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sources(full);
    if (!/\.tsx?$/.test(name) || /\.test\.tsx?$/.test(name)) return [];
    return [{ path: relative(process.cwd(), full), text: readFileSync(full, "utf8") }];
  });
}

describe("코드 경계(docs/ARCHITECTURE.md 6장)", () => {
  it("사진 주소는 fileUrl()로만 만든다", () => {
    expect(fileUrl("assets/library/a.png")).toBe("/api/file/assets/library/a.png");
    const offenders = sources()
      .filter((f) => f.path !== join("src", "config", "paths.ts"))
      .filter((f) => /\/api\/file\/\$\{/.test(f.text))
      .map((f) => f.path);
    expect(offenders).toEqual([]);
  });

  it("저장소(R2·Supabase)는 lib/storage 안에서만 직접 부른다", () => {
    const storageDir = join("src", "lib", "storage") + "/";
    const offenders = sources()
      .filter((f) => !f.path.startsWith(storageDir))
      .filter((f) => /DATA_BUCKET|from "@supabase\/|getSupabase\(/.test(f.text))
      .map((f) => f.path);
    expect(offenders).toEqual([]);
  });

  it("호스팅에 묶인 것은 한 곳씩에만 둔다(호스팅을 옮길 때 고칠 곳 — ARCHITECTURE 7장)", () => {
    const all = sources();
    const outside = (dir: string, re: RegExp) =>
      all.filter((f) => !f.path.startsWith(dir) && re.test(f.text)).map((f) => f.path);
    // Next.js 서버 캐시(unstable_cache·revalidateTag·revalidatePath)는 lib/cache 안에서만
    expect(outside(join("src", "lib", "cache") + "/", /from "next\/cache"/)).toEqual([]);
    // 클라우드플레어 연결(R2 등)은 lib/storage/data-store.ts에서만
    expect(outside(join("src", "lib", "storage", "data-store.ts"), /from "@opennextjs\/cloudflare"/)).toEqual([]);
    // 사이트 주소·예약 실행 비밀값·바깥 호출 한도 환경변수는 lib/hosting 안에서만
    expect(
      outside(join("src", "lib", "hosting") + "/", /process\.env\.(SITE_URL|CRON_SECRET|SYNC_SUBREQUEST_LIMIT)/),
    ).toEqual([]);
  });

  it("서버 코드의 바깥 호출은 countedFetch로 한다(클라우드플레어 무료 플랜 50번 한도를 세려고 — lib/hosting/subrequests.ts)", () => {
    const offenders = sources()
      .filter((f) => f.path.startsWith(join("src", "lib") + "/"))
      .filter((f) => f.path !== join("src", "lib", "hosting", "subrequests.ts"))
      .filter((f) => /(^|[^.\w])fetch\(/m.test(f.text))
      .map((f) => f.path);
    expect(offenders).toEqual([]);
  });
});

