import { describe, expect, it } from "vitest";
import type { GridShape } from "./types";
import { downNeighbor, gridCells, mergeCells, rightNeighbor, splitCell, validGridShape } from "./grid-shape";

const shape: GridShape = {
  cols: [1, 1],
  rows: [100, 100],
  areas: [
    ["ed1", "ed1"],
    ["ed2", "ed3"],
  ],
};

describe("칸 모양(직접 짜기)", () => {
  it("칸 목록은 위→아래, 왼쪽→오른쪽 순서이고 합친 칸의 범위를 안다", () => {
    expect(gridCells(shape).map((c) => [c.id, c.r0, c.c0, c.r1, c.c1])).toEqual([
      ["ed1", 0, 0, 0, 1],
      ["ed2", 1, 0, 1, 0],
      ["ed3", 1, 1, 1, 1],
    ]);
  });

  it("이상한 모양은 거절한다(직사각형이 아닌 합친 칸, 크기 불일치, 잘못된 이름)", () => {
    expect(validGridShape(shape)).toBe(shape);
    expect(validGridShape({ ...shape, areas: [["a", "b"], ["b", "b"]] })).toBeNull();
    expect(validGridShape({ ...shape, areas: [["a", "b"]] })).toBeNull();
    expect(validGridShape({ ...shape, areas: [["a b", "c"], ["d", "e"]] })).toBeNull();
    expect(validGridShape(undefined)).toBeNull();
  });

  it("이웃 칸 찾기와 합치기·나누기", () => {
    expect(rightNeighbor(shape, "ed2")?.id).toBe("ed3");
    expect(downNeighbor(shape, "ed2")).toBeNull();
    const merged = mergeCells(shape, "ed2", "ed3");
    expect(merged.areas[1]).toEqual(["ed2", "ed2"]);
    const split = splitCell(merged, "ed2", "ed");
    expect(split.areas[1][0]).toBe("ed2");
    expect(split.areas[1][1]).not.toBe("ed2");
    expect(validGridShape(split)).not.toBeNull();
  });
});
