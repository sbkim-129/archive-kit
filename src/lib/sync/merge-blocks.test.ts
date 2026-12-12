import { describe, expect, it } from "vitest";
import type { StoredBlock } from "@/lib/notion/types";
import { mergeBlockTrees } from "./merge-blocks";

const block = (id: string, children: StoredBlock[] = []): StoredBlock =>
  ({ id, type: "paragraph", content: {}, children }) as unknown as StoredBlock;

describe("mergeBlockTrees — 동기화는 아무것도 지우지 않는다(DEV-SPEC 3장)", () => {
  it("사라진 블록은 removed 표시로 남긴다", () => {
    const merged = mergeBlockTrees([block("a"), block("b")], [block("a")]);
    expect(merged.map((b) => [b.id, Boolean(b.removed)])).toEqual([
      ["a", false],
      ["b", true],
    ]);
  });

  it("안쪽(자식) 블록도 같은 규칙", () => {
    const merged = mergeBlockTrees([block("a", [block("a1"), block("a2")])], [block("a", [block("a1")])]);
    expect(merged[0].children.map((b) => [b.id, Boolean(b.removed)])).toEqual([
      ["a1", false],
      ["a2", true],
    ]);
  });

  it("새 블록은 새 내용 그대로", () => {
    expect(mergeBlockTrees([], [block("n")]).map((b) => b.id)).toEqual(["n"]);
  });
});
