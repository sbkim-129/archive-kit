import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { withDefaults } from "./cx";

/** 폴더 안의 .ts/.tsx 파일(테스트 제외)을 모두 모은다. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("도구 UI 부품(components/tool)", () => {
  it("읽는 면(방문자 화면) 코드는 도구 부품을 쓰지 않는다", () => {
    // 읽는 면은 DaisyUI 없이 테마 변수(--pa-*)만 쓴다(CLAUDE.md). 위젯 설정 폼(widgets/forms)은 도구 UI라 괜찮다.
    const root = join(process.cwd(), "src/components");
    const readingSurface = ["canvas", "post", "site", "effects", "widgets"]
      .flatMap((dir) => sourceFiles(join(root, dir)))
      .filter((path) => !relative(root, path).startsWith(join("widgets", "forms")));
    expect(readingSurface.length).toBeGreaterThan(0);
    const offenders = readingSurface.filter((path) => readFileSync(path, "utf8").includes('from "@/components/tool"'));
    expect(offenders.map((path) => relative(root, path))).toEqual([]);
  });

  it("className에 같은 종류를 주면 부품의 기본 class를 뺀다(withDefaults)", () => {
    const md = ["h-9", "px-3", "text-sm"];
    expect(withDefaults(undefined, md)).toBe("h-9 px-3 text-sm");
    expect(withDefaults("text-xs", md)).toBe("h-9 px-3");
    expect(withDefaults("h-11 px-2.5", md)).toBe("text-sm");
    // 글자색(text-[var(...)])은 글자 크기가 아니다. min-w·min-h도 너비·높이가 아니다.
    expect(withDefaults("text-[var(--tool-ink)] min-h-10", md)).toBe("h-9 px-3 text-sm");
    expect(withDefaults("w-40", ["w-full", "h-8"])).toBe("h-8");
    expect(withDefaults("flex-1", ["w-full"])).toBe("");
  });
});
