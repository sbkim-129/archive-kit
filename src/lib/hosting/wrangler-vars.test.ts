import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readWranglerVars, stripJsonc } from "./wrangler-vars";

describe("wrangler.jsonc 설정값 읽기", () => {
  it("주석·끝 쉼표를 빼되 따옴표 안의 // 는 그대로 둔다", () => {
    const text = `{
      // 사이트 이름
      "name": "a", /* 여러 줄
      주석 */
      "vars": { "SUPABASE_URL": "https://x.supabase.co", "Q": "say \\"//hi\\"", },
    }`;
    expect(JSON.parse(stripJsonc(text))).toEqual({
      name: "a",
      vars: { SUPABASE_URL: "https://x.supabase.co", Q: 'say "//hi"' },
    });
  });

  it("vars의 글자 값만 돌려주고, 파일이 없으면 빈 값", () => {
    const dir = mkdtempSync(join(tmpdir(), "wv-"));
    expect(readWranglerVars(dir)).toEqual({});
    writeFileSync(join(dir, "wrangler.jsonc"), `{ "vars": { "A": "1", "N": 2 } }`);
    expect(readWranglerVars(dir)).toEqual({ A: "1" });
  });

  it("이 저장소의 wrangler.jsonc를 읽을 수 있다", () => {
    expect(Object.keys(readWranglerVars())).toEqual(
      expect.arrayContaining(["SUPABASE_URL", "SITE_URL", "NOTION_PAIR_DB_ID", "NOTION_POST_DB_ID", "NOTION_NOTIFICATION_DB_ID"]),
    );
  });
});
