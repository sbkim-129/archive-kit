import { countedFetch } from "@/lib/hosting/subrequests";
/** 북마크 블록·친구 링크가 같이 쓰는 오픈 그래프 메타태그 파싱 도구. */

/** 상대 경로(/img.png)일 수 있어서 원본 주소 기준으로 절대 주소로 만든다. */
export function resolveUrl(maybeRelative: string, base: string): string | null {
  try {
    const resolved = new URL(maybeRelative, base);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      try {
        return String.fromCodePoint(n);
      } catch {
        return whole;
      }
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/**
 * 태그 하나(`<meta ...>`)의 속성을 읽는다. 큰따옴표·작은따옴표·따옴표 없음(압축된 HTML) 모두 받는다.
 * 예전엔 정규식 하나로 content를 읽어서, 따옴표 없는 속성이나 값 안의 작은따옴표(Kim's home)에서 깨졌다.
 */
function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g;
  const inner = tag.replace(/^<\s*[a-z]+/i, "").replace(/\/?>$/, "");
  let m: RegExpExecArray | null;
  while ((m = re.exec(inner))) {
    const name = m[1].toLowerCase();
    if (name in attrs) continue;
    attrs[name] = decodeHtmlEntities(m[2] ?? m[3] ?? m[4] ?? "").trim();
  }
  return attrs;
}

export interface OgMeta {
  title?: string;
  description?: string;
  /** og:image / twitter:image — 페이지가 고른 대표 이미지. */
  image?: string;
  /**
   * 대표 이미지가 없을 때 대신 쓸 만한 사이트 아이콘(apple-touch-icon → icon).
   * 손으로 만든 갠홈은 og 태그 없이 파비콘만 있는 경우가 많다.
   */
  icon?: string;
}

/** HTML 문자열에서 미리보기 정보를 뽑는다. og 태그가 없으면 <title>·description·아이콘으로 채운다. */
export function parseOgMeta(html: string): OgMeta {
  // 본문 한가운데 <meta>가 있는 경우(Next.js 스트리밍 메타데이터 등)도 있어서 문서 전체를 훑는다.
  const metas = new Map<string, string>();
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = parseAttributes(match[0]);
    const key = (attrs.property ?? attrs.name ?? attrs.itemprop ?? "").toLowerCase();
    const value = attrs.content;
    if (key && value && !metas.has(key)) metas.set(key, value);
  }
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      const value = metas.get(key);
      if (value) return value;
    }
    return undefined;
  };

  let icon: string | undefined;
  let iconRank = 0;
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = parseAttributes(match[0]);
    const rel = (attrs.rel ?? "").toLowerCase().split(/\s+/);
    if (!attrs.href) continue;
    const rank = rel.includes("apple-touch-icon") || rel.includes("apple-touch-icon-precomposed") ? 2 : rel.includes("icon") ? 1 : 0;
    if (rank > iconRank) {
      icon = attrs.href;
      iconRank = rank;
    }
  }

  const titleTag = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
  const title = pick("og:title", "twitter:title") ?? (titleTag ? decodeHtmlEntities(titleTag).replace(/\s+/g, " ").trim() : "");

  return {
    title: title || undefined,
    description: pick("og:description", "twitter:description", "description"),
    image: pick("og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src", "image"),
    icon,
  };
}

/** 응답 바이트를 그 페이지의 문자 인코딩(EUC-KR 같은 옛 한국어 사이트 포함)으로 읽는다. */
export function decodeHtml(bytes: ArrayBuffer, contentType: string | null): string {
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType ?? "")?.[1];
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 2048));
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  for (const label of [fromHeader, fromMeta, "utf-8"]) {
    if (!label) continue;
    try {
      return new TextDecoder(label).decode(bytes);
    } catch {
      // 모르는 인코딩 이름이면 다음 후보로.
    }
  }
  return new TextDecoder().decode(bytes);
}

/**
 * 미리보기 봇 이름이 들어간 주소로 먼저 부른다 — X(트위터)나 Next.js로 만든 사이트처럼, 미리보기 봇이라고
 * 알아챌 때만 og 태그를 <head>에 바로 내려주는 곳이 있어서. 그런데 "봇"이라는 이유로 막는 사이트도 있어서,
 * 실패하거나 아무것도 못 찾으면 평범한 브라우저 이름으로 한 번 더 부른다.
 */
const USER_AGENTS = [
  "Mozilla/5.0 (compatible; PairArchiveBot/1.0; Discordbot/2.0; +https://discordapp.com)",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
];

const FETCH_TIMEOUT_MS = 8000;

async function fetchHtml(url: string, userAgent: string): Promise<string | null> {
  try {
    const res = await countedFetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: "follow",
      headers: {
        "user-agent": userAgent,
        accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "accept-language": "ko,en;q=0.8",
      },
    });
    if (!res.ok) return null;
    return decodeHtml(await res.arrayBuffer(), res.headers.get("content-type"));
  } catch {
    return null;
  }
}

/**
 * 주소의 제목·설명·이미지를 읽어온다. 실패해도 null을 돌려줄 뿐 예외를 던지지 않는다 —
 * 호출부가 개별 실패를 신경 안 쓰고 계속 진행할 수 있게.
 */
export async function fetchOgMeta(url: string): Promise<{ html: string; meta: OgMeta } | null> {
  let fallback: { html: string; meta: OgMeta } | null = null;
  for (const userAgent of USER_AGENTS) {
    const html = await fetchHtml(url, userAgent);
    if (html === null) continue;
    const meta = parseOgMeta(html);
    if (meta.image || meta.description) return { html, meta };
    fallback ??= { html, meta };
  }
  return fallback;
}

/** 브라우저처럼 보이는 머리말 — 일부 이미지 서버는 이게 없으면 403을 준다. 친구 링크·북마크 미리보기 이미지용. */
export const PREVIEW_IMAGE_HEADERS: Record<string, string> = {
  "user-agent": USER_AGENTS[1],
  accept: "image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5",
};
