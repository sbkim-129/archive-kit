import { afterEach, describe, expect, it, vi } from "vitest";
import {
  budgetExhausted,
  countedFetch,
  openReserve,
  SubrequestBudgetExhausted,
  subrequestLimit,
  subrequestsUsed,
  trackRefusals,
  withSubrequestBudget,
} from "./subrequests";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("바깥 호출 예산", () => {
  it("예산 밖에서는 세지도 막지도 않는다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
    for (let i = 0; i < 5; i++) await countedFetch("https://x.test");
    expect(subrequestsUsed()).toBe(0);
    expect(budgetExhausted()).toBe(false);
  });

  it("한도까지만 부르고 그 뒤는 부르지 않고 거절한다. 남겨 둔 몫은 openReserve 뒤에 쓴다", async () => {
    const fetchMock = vi.fn(async () => new Response("ok"));
    vi.stubGlobal("fetch", fetchMock);
    await withSubrequestBudget(5, 2, async () => {
      for (let i = 0; i < 3; i++) await countedFetch("https://x.test");
      expect(budgetExhausted()).toBe(true);
      await expect(countedFetch("https://x.test")).rejects.toBeInstanceOf(SubrequestBudgetExhausted);
      openReserve();
      await countedFetch("https://x.test");
      await countedFetch("https://x.test");
      await expect(countedFetch("https://x.test")).rejects.toBeInstanceOf(SubrequestBudgetExhausted);
      expect(subrequestsUsed()).toBe(5);
    });
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("오류를 삼키는 코드 안에서 거절돼도 trackRefusals가 알아챈다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
    await withSubrequestBudget(1, 0, async () => {
      const first = await trackRefusals(async () => {
        await countedFetch("https://x.test");
        return "done";
      });
      expect(first).toEqual({ result: "done", refused: false });

      const second = await trackRefusals(async () => {
        await countedFetch("https://x.test").catch(() => null); // 미리보기처럼 실패를 삼킨다
        return "partial";
      });
      expect(second.refused).toBe(true);
    });
  });

  it("한도는 환경변수로 바꿀 수 있고, 안전 여유 2를 뺀다", () => {
    expect(subrequestLimit()).toBe(48);
    vi.stubEnv("SYNC_SUBREQUEST_LIMIT", "1000");
    expect(subrequestLimit()).toBe(998);
    vi.stubEnv("SYNC_SUBREQUEST_LIMIT", "abc");
    expect(subrequestLimit()).toBe(48);
  });
});
