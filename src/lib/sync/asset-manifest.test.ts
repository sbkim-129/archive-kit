import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/storage/data-store", () => ({ readJson: vi.fn(async () => null), writeJson: vi.fn(async () => ({})) }));
vi.mock("./copy-image", () => ({
  coverKeyOf: (url: string) => url.split("?")[0],
}));

const { reuseOrProduce } = await import("./asset-manifest");
const { countedFetch, SubrequestBudgetExhausted, withSubrequestBudget } = await import("@/lib/hosting/subrequests");

afterEach(() => vi.unstubAllGlobals());

const manifest = () => ({ postId: "p", entries: {}, changed: false });

describe("이미 복사한 사진 목록", () => {
  it("같은 원본(서명만 다름)이면 다시 만들지 않는다", async () => {
    const m = manifest();
    const produce = vi.fn(async () => "assets/p/b1.png");
    await reuseOrProduce(m, "b1", "https://files.test/a.png?sig=1", produce);
    const again = await reuseOrProduce(m, "b1", "https://files.test/a.png?sig=2", produce);
    expect(again).toEqual({ value: "assets/p/b1.png", reused: true });
    expect(produce).toHaveBeenCalledTimes(1);
    expect(m.changed).toBe(true);
  });

  it("원본이 바뀌면 새로 만든다", async () => {
    const m = manifest();
    await reuseOrProduce(m, "b1", "https://files.test/a.png", async () => "old");
    const next = await reuseOrProduce(m, "b1", "https://files.test/b.png", async () => "new");
    expect(next).toEqual({ value: "new", reused: false });
  });

  it("만드는 도중 한도에 걸리면(오류를 삼켰어도) 적지 않고 거절을 알린다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
    const m = manifest();
    await withSubrequestBudget(0, 0, async () => {
      await expect(
        reuseOrProduce(m, "b1", "https://files.test/a.png", async () => {
          await countedFetch("https://files.test/a.png").catch(() => null);
          return { title: undefined };
        }),
      ).rejects.toBeInstanceOf(SubrequestBudgetExhausted);
    });
    expect(m.entries).toEqual({});
  });
});
