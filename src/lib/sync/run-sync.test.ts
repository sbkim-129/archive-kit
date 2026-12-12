import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IndexDocument, PostDocument, StoredBlock } from "@/lib/notion/types";

/**
 * 동기화 실행(runSync)의 동작을 고정하는 테스트. 노션·저장소·캐시는 모두 가짜로 바꿔 넣는다.
 * 리팩토링(R6-다: 잠금·동시 처리·백업 재사용) 전에 먼저 두고, 바꾼 뒤에도 같은 결과가 나오는지 본다.
 */

type FakePage = { id: string; last_edited_time: string; published: boolean; title: string; pairId?: string };

const fake = vi.hoisted(() => ({
  pairPages: [] as { id: string }[],
  postPages: [] as FakePage[],
  blobs: new Map<string, unknown>(),
  reads: [] as string[],
  writes: [] as string[],
  blockCalls: [] as string[],
  lock: null as null | { token: string; startedAt: string },
  /** 글 본문을 읽을 때 바깥 호출을 몇 번 하는 것으로 칠지(나눠서 동기화 테스트용). */
  fetchPerPost: 0,
}));

vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/cache/pages", () => ({ refreshPublicPages: vi.fn() }));
vi.mock("@/lib/storage/supabase-backup", () => ({ readSupabaseBackup: vi.fn(async () => ({ decor: [], guestbook: [] })) }));
vi.mock("./sync-notifications", () => ({ syncNotifications: vi.fn(async () => 0) }));
vi.mock("@/lib/storage/data-store", () => ({
  readJson: vi.fn(async (path: string) => {
    fake.reads.push(path);
    return fake.blobs.has(path) ? structuredClone(fake.blobs.get(path)) : null;
  }),
  writeJson: vi.fn(async (path: string, value: unknown) => {
    fake.writes.push(path);
    fake.blobs.set(path, structuredClone(value));
  }),
}));
vi.mock("@/lib/notion/queries", () => ({
  listAllPairPages: vi.fn(async () => fake.pairPages),
  listAllPostPages: vi.fn(async () => fake.postPages),
  isPublished: (page: FakePage) => page.published,
  listBlocksRecursive: vi.fn(async (id: string) => {
    const { countedFetch } = await import("@/lib/hosting/subrequests");
    for (let i = 0; i < fake.fetchPerPost; i++) await countedFetch("https://notion.test/blocks");
    fake.blockCalls.push(id);
    // 글마다 블록 하나 — 내용에 수정 시각을 넣어 "다시 읽었는지" 알 수 있게.
    const page = fake.postPages.find((p) => p.id === id)!;
    return [{ id: `${id}-b1`, text: page.last_edited_time, children: [] }];
  }),
}));
vi.mock("@/lib/notion/pairs", () => ({
  toSyncedPair: (page: { id: string }, coverPath: string | null) => ({ id: page.id, name: page.id, coverPath }),
}));
vi.mock("@/lib/notion/posts", () => ({
  getPostMeta: (page: FakePage) => ({ title: page.title, pairId: page.pairId ?? null }),
}));
vi.mock("./copy-image", () => ({ copyCoverIfChanged: vi.fn(async () => null) }));
vi.mock("./normalize-blocks", () => ({
  normalizeBlocks: vi.fn(async (_postId: string, nodes: { id: string; text: string }[]) =>
    nodes.map((n) => ({ id: n.id, type: "paragraph", content: { text: n.text }, children: [] }) as unknown as StoredBlock),
  ),
}));
vi.mock("@/lib/storage/sync-lock-store", () => ({
  insertLockRow: vi.fn(async (token: string, startedAt: string) => {
    if (fake.lock) return false;
    fake.lock = { token, startedAt };
    return true;
  }),
  readLockRow: vi.fn(async () => fake.lock),
  deleteLockRow: vi.fn(async (token: string) => {
    if (fake.lock?.token === token) fake.lock = null;
  }),
}));

const { runSync } = await import("./run-sync");

const TODAY = new Date().toISOString().slice(0, 10);

function page(id: string, edited: string, extra: Partial<FakePage> = {}): FakePage {
  return { id, last_edited_time: edited, published: true, title: `${id} 제목`, ...extra };
}

function storedIndex(): IndexDocument {
  return fake.blobs.get("data/index.json") as IndexDocument;
}

beforeEach(() => {
  fake.pairPages = [{ id: "pair1" }];
  fake.postPages = [];
  fake.blobs = new Map();
  fake.reads = [];
  fake.writes = [];
  fake.blockCalls = [];
  fake.lock = null;
  fake.fetchPerPost = 0;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("동기화(runSync)", () => {
  it("처음 동기화: 작성 완료 글은 본문을 저장하고, 아닌 글은 숨김으로 남긴다. 백업도 하나 만든다", async () => {
    fake.postPages = [page("a", "t1"), page("b", "t1", { published: false }), page("c", "t1")];
    const stats = await runSync();

    expect(stats).toMatchObject({ added: 2, updated: 0, hidden: 1, imagesCopied: 0, notifications: 0 });
    const index = storedIndex();
    expect(Object.keys(index.posts)).toEqual(["a", "b", "c"]);
    expect(index.posts.a).toMatchObject({ hidden: false, hiddenReason: null, lastEditedTime: "t1" });
    expect(index.posts.b).toMatchObject({ hidden: true, hiddenReason: "작성 완료 해제" });
    expect(index.lastBackupDate).toBe(TODAY);
    expect(fake.blockCalls.sort()).toEqual(["a", "c"]);
    expect((fake.blobs.get("data/posts/a.json") as PostDocument).blocks[0].id).toBe("a-b1");

    const backup = fake.blobs.get(`data/backups/${TODAY}.json`) as { postDocs: Record<string, PostDocument | null> };
    expect(Object.keys(backup.postDocs).sort()).toEqual(["a", "b", "c"]);
    expect(backup.postDocs.a?.id).toBe("a");
    expect(backup.postDocs.b).toBeNull();
  });

  it("두 번째 동기화: 안 바뀐 글은 본문을 다시 읽지 않고, 바뀐 글만 다시 읽는다. 같은 날 백업은 다시 만들지 않는다", async () => {
    fake.postPages = [page("a", "t1"), page("c", "t1")];
    await runSync();
    fake.blockCalls = [];
    fake.writes = [];

    fake.postPages = [page("a", "t1"), page("c", "t2")];
    const stats = await runSync();

    expect(stats).toMatchObject({ added: 0, updated: 1, hidden: 0 });
    expect(fake.blockCalls).toEqual(["c"]);
    expect(fake.writes).not.toContain(`data/backups/${TODAY}.json`);
    expect(fake.writes).not.toContain("data/posts/a.json");
    expect(storedIndex().posts.c.lastEditedTime).toBe("t2");
  });

  it("노션에서 사라진 글은 지우지 않고 숨김 표시만 한다. 본문 파일도 그대로", async () => {
    fake.postPages = [page("a", "t1"), page("gone", "t1")];
    await runSync();
    fake.postPages = [page("a", "t1")];
    const stats = await runSync();

    expect(stats.hidden).toBe(1);
    expect(storedIndex().posts.gone).toMatchObject({ hidden: true, hiddenReason: "노션에서 사라짐", title: "gone 제목" });
    expect(fake.blobs.has("data/posts/gone.json")).toBe(true);
  });

  it("바뀐 글에서 빠진 블록은 지우지 않고 removed로 남긴다", async () => {
    fake.postPages = [page("a", "t1")];
    await runSync();
    const doc = fake.blobs.get("data/posts/a.json") as PostDocument;
    doc.blocks.push({ id: "old-block", type: "paragraph", children: [] } as unknown as StoredBlock);
    fake.blobs.set("data/posts/a.json", doc);

    fake.postPages = [page("a", "t2")];
    await runSync();
    const after = fake.blobs.get("data/posts/a.json") as PostDocument;
    expect(after.blocks.map((b) => [b.id, Boolean(b.removed)])).toEqual([
      ["a-b1", false],
      ["old-block", true],
    ]);
  });

  it("글이 많아도 결과의 순서와 내용은 노션 순서 그대로다", async () => {
    fake.postPages = Array.from({ length: 12 }, (_, i) => page(`p${String(i).padStart(2, "0")}`, "t1"));
    await runSync();
    expect(Object.keys(storedIndex().posts)).toEqual(fake.postPages.map((p) => p.id));
    expect(fake.blockCalls.sort()).toEqual(fake.postPages.map((p) => p.id));
  });

  it("다른 동기화가 돌고 있으면 아무것도 읽거나 쓰지 않고 멈춘다", async () => {
    fake.postPages = [page("a", "t1")];
    fake.lock = { token: "other", startedAt: new Date().toISOString() };
    await expect(runSync()).rejects.toThrow("다른 동기화가 아직 진행 중");
    expect(fake.writes).toEqual([]);
    expect(fake.blockCalls).toEqual([]);
    expect(fake.lock?.token).toBe("other");
  });

  it("끝나면 잠금이 풀린다", async () => {
    fake.postPages = [page("a", "t1")];
    await runSync();
    expect(fake.lock).toBeNull();
  });

  it("백업을 만들 때 이번에 새로 저장한 본문은 다시 읽지 않고, 안 바뀐 글만 저장소에서 읽는다", async () => {
    fake.postPages = [page("a", "t1"), page("b", "t1")];
    await runSync();
    // 다음 날 동기화인 셈 치고 백업 날짜를 지운다.
    const index = storedIndex();
    fake.blobs.set("data/index.json", { ...index, lastBackupDate: "2000-01-01" });
    fake.reads = [];

    fake.postPages = [page("a", "t2"), page("b", "t1")];
    await runSync();
    // a: 바뀌어서 예전 본문을 한 번(합치기용) 읽고, 백업에서는 안 읽는다. b: 안 바뀌어서 백업 때 한 번 읽는다.
    expect(fake.reads.filter((p) => p === "data/posts/a.json")).toHaveLength(1);
    expect(fake.reads.filter((p) => p === "data/posts/b.json")).toHaveLength(1);
    const backup = fake.blobs.get(`data/backups/${TODAY}.json`) as { postDocs: Record<string, PostDocument | null> };
    expect(backup.postDocs.a?.lastEditedTime).toBe("t2");
    expect(backup.postDocs.b?.lastEditedTime).toBe("t1");
  });

  describe("바깥 호출 한도 안에서 나눠서 동기화", () => {
    beforeEach(() => {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
      // 한도 13 → 안전 여유 2, 마무리 몫 8을 빼면 글에 쓸 수 있는 건 3번.
      vi.stubEnv("SYNC_SUBREQUEST_LIMIT", "13");
      fake.fetchPerPost = 2;
    });

    it("한 번에 다 못 하면 남은 글 수를 알려 주고, 못 끝낸 새 글은 아직 목차에 넣지 않는다", async () => {
      fake.postPages = ["a", "b", "c", "d", "e"].map((id) => page(id, "t1"));
      const stats = await runSync();

      expect(stats.remaining).toBeGreaterThan(0);
      const index = storedIndex();
      const saved = Object.keys(index.posts);
      expect(saved.length + (stats.remaining ?? 0)).toBe(5);
      for (const id of saved) expect(fake.blobs.has(`data/posts/${id}.json`)).toBe(true);
      expect(stats.added).toBe(saved.length);
    });

    it("다시 돌리면 이어서 해서 결국 모든 글이 저장된다", async () => {
      fake.postPages = ["a", "b", "c", "d", "e", "f", "g"].map((id) => page(id, "t1"));
      let stats = await runSync();
      for (let round = 0; round < 20 && (stats.remaining ?? 0) > 0; round++) stats = await runSync();

      expect(stats.remaining).toBe(0);
      expect(Object.keys(storedIndex().posts).sort()).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
      expect(Object.values(storedIndex().posts).every((p) => !p.hidden)).toBe(true);
    });

    it("못 끝낸 수정 글은 예전 요약을 그대로 둬서 다음 번에 다시 바뀐 글로 본다", async () => {
      fake.fetchPerPost = 0;
      fake.postPages = ["a", "b", "c", "d"].map((id) => page(id, "t1"));
      await runSync();

      fake.fetchPerPost = 2;
      fake.postPages = ["a", "b", "c", "d"].map((id) => page(id, "t2"));
      const stats = await runSync();

      expect(stats.remaining).toBeGreaterThan(0);
      const posts = storedIndex().posts;
      expect(Object.keys(posts).sort()).toEqual(["a", "b", "c", "d"]);
      const stale = Object.values(posts).filter((p) => p.lastEditedTime === "t1");
      expect(stale.length).toBe(stats.remaining);
      expect(stale.every((p) => !p.hidden)).toBe(true);
    });
  });
});
