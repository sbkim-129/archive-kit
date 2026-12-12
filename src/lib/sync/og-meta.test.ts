import { describe, expect, it } from "vitest";
import { decodeHtml, parseOgMeta, resolveUrl } from "./og-meta";

describe("parseOgMeta", () => {
  it("일반적인 og 태그를 읽는다(속성 순서 상관없이)", () => {
    const html = `<head>
      <meta property="og:title" content="우리 집">
      <meta content="소개글" property="og:description" />
      <meta property="og:image" content="https://example.com/a.png?x=1&amp;y=2">
    </head>`;
    expect(parseOgMeta(html)).toEqual({
      title: "우리 집",
      description: "소개글",
      image: "https://example.com/a.png?x=1&y=2",
      icon: undefined,
    });
  });

  it("값 안의 작은따옴표에서 잘리지 않는다", () => {
    const html = `<meta property="og:title" content="Kim's home"><meta property='og:description' content='say "hi"'>`;
    const meta = parseOgMeta(html);
    expect(meta.title).toBe("Kim's home");
    expect(meta.description).toBe('say "hi"');
  });

  it("따옴표 없는 속성(압축된 HTML)도 읽는다", () => {
    const html = `<meta property=og:image content=https://example.com/b.jpg?w=1200><meta name=description content=hello>`;
    const meta = parseOgMeta(html);
    expect(meta.image).toBe("https://example.com/b.jpg?w=1200");
    expect(meta.description).toBe("hello");
  });

  it("og 태그가 없으면 <title>·description·아이콘으로 채운다", () => {
    const html = `<html><head><title>  친구네 &#x27;갠홈&#39;  </title>
      <meta name="description" content="손으로 만든 홈">
      <link rel="icon" href="/favicon.png">
      <link rel="apple-touch-icon" href="/apple.png">
    </head></html>`;
    expect(parseOgMeta(html)).toEqual({
      title: "친구네 '갠홈'",
      description: "손으로 만든 홈",
      image: undefined,
      icon: "/apple.png",
    });
  });

  it("og:title이 있으면 <title>보다 먼저 쓴다", () => {
    const html = `<title>탭 제목</title><meta property="og:title" content="미리보기 제목">`;
    expect(parseOgMeta(html).title).toBe("미리보기 제목");
  });

  it("twitter 태그를 대신 쓴다", () => {
    const html = `<meta name="twitter:image" content="/t.png"><meta name="twitter:title" content="T">`;
    const meta = parseOgMeta(html);
    expect(meta.image).toBe("/t.png");
    expect(meta.title).toBe("T");
  });

  it("본문 안쪽(스트리밍된 메타데이터)에 있는 태그도 찾는다", () => {
    const html = `<html><head></head><body><div>...</div><div hidden><meta property="og:image" content="https://e.com/og"></div></body></html>`;
    expect(parseOgMeta(html).image).toBe("https://e.com/og");
  });
});

describe("decodeHtml", () => {
  it("EUC-KR 페이지를 한글로 읽는다", () => {
    // "안녕" (EUC-KR)
    const bytes = new Uint8Array([0xbe, 0xc8, 0xb3, 0xe7]).buffer;
    expect(decodeHtml(bytes, "text/html; charset=euc-kr")).toBe("안녕");
  });

  it("머리말에 없으면 <meta charset>을 본다", () => {
    const head = new TextEncoder().encode('<meta charset="euc-kr"><title>');
    const body = new Uint8Array([0xbe, 0xc8, 0xb3, 0xe7]);
    const bytes = new Uint8Array([...head, ...body]).buffer;
    expect(decodeHtml(bytes, "text/html")).toContain("안녕");
  });

  it("모르는 인코딩 이름이면 UTF-8로 읽는다", () => {
    const bytes = new TextEncoder().encode("안녕").buffer as ArrayBuffer;
    expect(decodeHtml(bytes, "text/html; charset=nope")).toBe("안녕");
  });
});

describe("resolveUrl", () => {
  it("상대 주소를 원본 기준으로 바꾸고, http(s)가 아니면 버린다", () => {
    expect(resolveUrl("/a.png", "https://e.com/x/y")).toBe("https://e.com/a.png");
    expect(resolveUrl("//cdn.e.com/a.png", "https://e.com")).toBe("https://cdn.e.com/a.png");
    expect(resolveUrl("data:image/png;base64,AAA", "https://e.com")).toBeNull();
    expect(resolveUrl("javascript:alert(1)", "https://e.com")).toBeNull();
  });
});
