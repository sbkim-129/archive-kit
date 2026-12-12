import { describe, expect, it } from "vitest";
import { VISIBILITY } from "@/config/notion";
import type { SyncedPostSummary } from "./types";
import { isListableForVisitor } from "./visibility";

const post = (extra: Partial<SyncedPostSummary>) => ({ hidden: false, visibility: VISIBILITY.public, ...extra }) as SyncedPostSummary;

describe("방문자 목록에 보일 글", () => {
  it("공개·비밀번호 글은 보이고, 비공개·숨김 글은 안 보인다", () => {
    expect(isListableForVisitor(post({}))).toBe(true);
    expect(isListableForVisitor(post({ visibility: VISIBILITY.password }))).toBe(true);
    expect(isListableForVisitor(post({ visibility: VISIBILITY.private }))).toBe(false);
    expect(isListableForVisitor(post({ hidden: true }))).toBe(false);
  });
});
