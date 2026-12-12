import type { PageObjectResponse } from "@notionhq/client";
import { describe, expect, it } from "vitest";
import { POST_PROPS, VISIBILITY } from "@/config/notion";
import { getPostVisibility } from "./posts";

/** 공개 범위 선택값만 가진 노션 페이지 흉내. null이면 비어 있음. */
const page = (name: string | null) =>
  ({
    properties: { [POST_PROPS.visibility]: { type: "select", select: name ? { name } : null } },
  }) as unknown as PageObjectResponse;

describe("글 공개 범위 읽기", () => {
  it("공개·비밀번호는 그대로", () => {
    expect(getPostVisibility(page(VISIBILITY.public))).toBe(VISIBILITY.public);
    expect(getPostVisibility(page(VISIBILITY.password))).toBe(VISIBILITY.password);
  });

  it("비어 있거나 모르는 값이면 비공개(CLAUDE.md 원칙)", () => {
    expect(getPostVisibility(page(null))).toBe(VISIBILITY.private);
    expect(getPostVisibility(page("아무거나"))).toBe(VISIBILITY.private);
    expect(getPostVisibility({ properties: {} } as unknown as PageObjectResponse)).toBe(VISIBILITY.private);
  });
});
