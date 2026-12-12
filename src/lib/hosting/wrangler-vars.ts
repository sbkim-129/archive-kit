import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * wrangler.jsonc의 "vars"(비밀 아닌 설정값)를 읽는다. 빌드 때 next.config.ts가 SUPABASE_URL을 얻으려고 쓴다
 * (사진 주소 연결 rewrites는 빌드 때 정해져서). 사이트가 돌 때는 클라우드플레어가 vars를 process.env로 넣어 주므로
 * 이 함수를 쓰지 않는다. 설정값을 한 파일(wrangler.jsonc)에만 적으면 되게 하려는 것.
 */
export function readWranglerVars(dir = process.cwd()): Record<string, string> {
  let text: string;
  try {
    text = readFileSync(join(dir, "wrangler.jsonc"), "utf8");
  } catch {
    return {};
  }
  const config = JSON.parse(stripJsonc(text)) as { vars?: Record<string, unknown> };
  return Object.fromEntries(
    Object.entries(config.vars ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

/** JSONC(주석·끝 쉼표 허용 JSON)를 JSON으로. 따옴표 안의 "//"(주소 등)는 건드리지 않는다. */
export function stripJsonc(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      out += ch;
      if (ch === "\\") out += text[++i] ?? "";
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
    } else if (ch === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (ch === "/" && text[i + 1] === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
      i++;
    } else {
      out += ch;
    }
  }
  // 끝 쉼표: , 뒤에 공백만 있고 ] 나 } 가 오면 뺀다(따옴표 밖만 남은 상태라 안전).
  return out.replace(/,(\s*[\]}])/g, "$1");
}
