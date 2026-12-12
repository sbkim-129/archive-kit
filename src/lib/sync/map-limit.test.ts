import { describe, expect, it } from "vitest";
import { mapLimit } from "./map-limit";

const tick = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("mapLimit(몇 개씩 동시에 처리)", () => {
  it("결과는 넣은 순서 그대로, 동시에 도는 개수는 limit을 넘지 않는다", async () => {
    let running = 0;
    let most = 0;
    const out = await mapLimit([30, 5, 20, 1, 10, 2], 3, async (ms, i) => {
      running++;
      most = Math.max(most, running);
      await tick(ms);
      running--;
      return `${i}:${ms}`;
    });
    expect(out).toEqual(["0:30", "1:5", "2:20", "3:1", "4:10", "5:2"]);
    expect(most).toBe(3);
  });

  it("빈 목록이면 빈 결과", async () => {
    expect(await mapLimit([], 3, async () => 1)).toEqual([]);
  });

  it("하나가 실패하면 그 오류로 끝나고, 새 일은 더 시작하지 않는다", async () => {
    const started: number[] = [];
    await expect(
      mapLimit([1, 2, 3, 4, 5, 6], 2, async (n) => {
        started.push(n);
        await tick(5);
        if (n === 2) throw new Error("실패 2");
        return n;
      }),
    ).rejects.toThrow("실패 2");
    expect(started).not.toContain(6);
  });
});
