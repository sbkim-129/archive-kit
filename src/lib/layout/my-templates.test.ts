import { describe, expect, it } from "vitest";
import { validTemplates } from "./my-templates";

const shape = { cols: [1], rows: [1], areas: [["F1"]] };

describe("내 템플릿 저장 검사", () => {
  it("올바른 목록은 이름 앞뒤 빈칸만 다듬어 통과", () => {
    expect(validTemplates([{ id: "t1", name: " 표지 ", kind: "editorial", shape }])).toEqual([
      { id: "t1", name: "표지", kind: "editorial", shape },
    ]);
  });

  it("하나라도 이상하면 전체 거절", () => {
    expect(validTemplates([{ id: "t1", name: "", kind: "editorial", shape }])).toBeNull();
    expect(validTemplates([{ id: "t1", name: "a", kind: "unknown", shape }])).toBeNull();
    expect(validTemplates([{ id: "t 1", name: "a", kind: "editorial", shape }])).toBeNull();
    expect(validTemplates([{ id: "t1", name: "a", kind: "desktop", cells: [{ id: "D1", left: 0, top: 0 }] }])).toBeNull();
    expect(validTemplates("x")).toBeNull();
  });
});
