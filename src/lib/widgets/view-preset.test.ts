import { describe, expect, it } from "vitest";
import type { SyncedPostSummary } from "@/lib/notion/types";
import { applyViewPreset, pickedPostIds } from "./view-preset";

const post = (id: string, extra: Partial<SyncedPostSummary> = {}): SyncedPostSummary =>
  ({ id, title: id, pairId: "p1", kind: "서사", tags: [], date: null, summary: "", order: null, visibility: "공개", coverPath: null, lastEditedTime: "", hidden: false, hiddenReason: null, ...extra }) as SyncedPostSummary;

const posts = [
  post("a", { date: "2025-01-01", tags: ["봄"] }),
  post("b", { date: "2025-03-01", pairId: "p2", kind: "채팅 로그" }),
  post("c", { date: "2025-02-01", tags: ["봄", "밤"] }),
];
const ids = (list: SyncedPostSummary[]) => list.map((p) => p.id);

describe("위젯이 보여줄 글 고르기(applyViewPreset)", () => {
  it("고른 글(postIds)만, 날짜순으로", () => {
    expect(ids(applyViewPreset(posts, { postIds: ["a", "b"], sortOrder: "desc" }))).toEqual(["b", "a"]);
    expect(ids(applyViewPreset(posts, { postIds: ["a", "b"], sortOrder: "asc" }))).toEqual(["a", "b"]);
    expect(ids(applyViewPreset(posts, { postIds: [] }))).toEqual([]);
  });

  it("고른 글이 있어도 페어 범위(pairId)는 지킨다", () => {
    expect(ids(applyViewPreset(posts, { postIds: ["a", "b"], pairId: "p1" }))).toEqual(["a"]);
  });

  it("예전 조건(페어·종류·태그·개수)으로 저장된 설정도 그대로 읽는다", () => {
    expect(ids(applyViewPreset(posts, { tags: ["봄"], sortOrder: "desc" }))).toEqual(["c", "a"]);
    expect(ids(applyViewPreset(posts, { pairIds: ["p2"] }))).toEqual(["b"]);
    expect(ids(applyViewPreset(posts, { kinds: ["서사"], sortOrder: "asc", limit: 1 }))).toEqual(["a"]);
  });

  it("체크박스에 표시할 글: 고른 글이 없으면 조건에 맞는 글", () => {
    expect(pickedPostIds(posts, { postIds: ["c"] })).toEqual(["c"]);
    expect(pickedPostIds(posts, { tags: ["밤"] })).toEqual(["c"]);
  });
});
