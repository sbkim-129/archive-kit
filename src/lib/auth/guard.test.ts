import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** src/app/api/admin 아래의 route.ts 전부. */
function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return routeFiles(path);
    return entry.name === "route.ts" ? [path] : [];
  });
}

const ADMIN_API = join(process.cwd(), "src/app/api/admin");
/** 로그인 전에 불려야 하는 API(로그인)와 로그인 표시를 지우기만 하는 API(로그아웃). */
const PUBLIC = new Set(["login/route.ts", "logout/route.ts"]);

describe("관리자 API는 전부 관리자 확인을 거친다", () => {
  const files = routeFiles(ADMIN_API).filter((f) => !PUBLIC.has(relative(ADMIN_API, f)));

  it("검사할 API가 있다", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files.map((f) => [relative(ADMIN_API, f), f]))("%s", (_name, file) => {
    const source = readFileSync(file, "utf8");
    // 내보낸 처리 함수(GET·POST 등)마다, 다음 처리 함수가 나오기 전에 관리자 확인이 있어야 한다.
    const handlers = source.split(/^export async function (?=GET|POST|PUT|PATCH|DELETE)/m).slice(1);
    expect(handlers.length).toBeGreaterThan(0);
    for (const body of handlers) {
      const firstLines = body.split("\n").slice(0, 4).join("\n");
      expect(firstLines).toContain("await denyUnlessAdmin()");
      expect(firstLines).toContain("if (denied) return denied;");
    }
  });
});
