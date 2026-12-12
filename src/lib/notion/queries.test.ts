import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * 블록 이어 읽기(listBlocksRecursive + progress). 노션은 가짜로 바꾼다: 부모마다 블록이 몇 개 있고, 한 번에 2개씩 준다.
 * 바깥 호출 한도에 걸려 멈춰도, progress를 넘겨 다시 부르면 처음부터가 아니라 이어서 읽어야 한다.
 */
const fake = vi.hoisted(() => ({
  /** 부모 ID → 자식 블록 ID 목록 */
  tree: {} as Record<string, string[]>,
  calls: [] as string[],
}));

vi.mock("./client", () => ({
  getNotionClient: () => ({
    blocks: {
      children: {
        list: async ({ block_id, start_cursor }: { block_id: string; start_cursor?: string }) => {
          const { countedFetch } = await import("@/lib/hosting/subrequests");
          await countedFetch("https://notion.test/blocks");
          fake.calls.push(`${block_id}@${start_cursor ?? 0}`);
          const all = fake.tree[block_id] ?? [];
          const from = Number(start_cursor ?? 0);
          const ids = all.slice(from, from + 2);
          const more = from + 2 < all.length;
          return {
            results: ids.map((id) => ({ object: "block", id, type: "paragraph", has_children: Boolean(fake.tree[id]) })),
            has_more: more,
            next_cursor: more ? String(from + 2) : null,
          };
        },
      },
    },
  }),
}));

const { listBlocksRecursive } = await import("./queries");
const { withSubrequestBudget } = await import("@/lib/hosting/subrequests");

afterEach(() => {
  fake.calls = [];
  vi.unstubAllGlobals();
});

function ids(nodes: { id: string; children: unknown[] }[]): unknown[] {
  return nodes.map((n) => (n.children.length ? { [n.id]: ids(n.children as never) } : n.id));
}

describe("블록 이어 읽기", () => {
  it("한도에 걸려 멈춰도 다음에 이어서 읽어 결국 전체를 같은 모양으로 읽는다(이미 읽은 쪽은 다시 안 부른다)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
    fake.tree = { page: ["a", "b", "c", "d", "e"], b: ["b1", "b2", "b3"], e: ["e1"] };
    const progress = { lists: {}, changed: false };

    let result: Awaited<ReturnType<typeof listBlocksRecursive>> | null = null;
    for (let round = 0; round < 10 && !result; round++) {
      progress.changed = false;
      result = await withSubrequestBudget(2, 0, () => listBlocksRecursive("page", progress)).catch(() => null);
      if (!result) expect(progress.changed).toBe(true); // 멈춘 회차에도 조금씩은 나아간다
    }

    expect(result && ids(result)).toEqual(["a", { b: ["b1", "b2", "b3"] }, "c", "d", { e: ["e1"] }]);
    // 쪽마다 정확히 한 번씩만 불렀다: page 3쪽 + b 2쪽 + e 1쪽.
    expect(fake.calls.sort()).toEqual(["b@0", "b@2", "e@0", "page@0", "page@2", "page@4"]);
  });

  it("progress 없이 부르면 예전처럼 한 번에 다 읽는다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
    fake.tree = { page: ["a", "b", "c"] };
    const result = await listBlocksRecursive("page");
    expect(ids(result)).toEqual(["a", "b", "c"]);
  });
});
