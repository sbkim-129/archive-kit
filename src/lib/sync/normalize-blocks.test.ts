import { describe, expect, it, vi } from "vitest";
import type { NotionBlockNode } from "@/lib/notion/queries";

/** 사진 블록: 바깥 링크 사진의 원본이 안 열리면 그 사진만 빼고 계속, 노션에 올린 사진이 실패하면 글을 다시 하게 던진다. */
vi.mock("./copy-image", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./copy-image")>();
  const { SourceUnavailableError } = actual;
  return {
    ...actual,
    copyNotionFile: vi.fn(async (_postId: string, blockId: string, url: string) => {
      if (url.includes("dead")) throw new SourceUnavailableError(`원본 파일이 열리지 않아요 (404): ${url}`);
      if (url.includes("storage-down")) throw new Error("Supabase 사진 올리기 실패");
      return { blobPath: `assets/notion/p/${blockId}.png`, contentType: "image/png" };
    }),
  };
});

const { normalizeBlocks } = await import("./normalize-blocks");

function imageBlock(id: string, type: "external" | "file", url: string): NotionBlockNode {
  return {
    id,
    type: "image",
    image: { type, [type]: { url }, caption: [] },
    children: [],
  } as unknown as NotionBlockNode;
}

describe("사진 블록 정리", () => {
  it("원본이 안 열리는 바깥 링크 사진은 빼고 계속하고, 원본 주소와 실패 이유를 남긴다", async () => {
    const counters = { imagesCopied: 0, failedImages: [] as string[] };
    const blocks = await normalizeBlocks(
      "p",
      [imageBlock("ok", "external", "https://x.test/ok.png"), imageBlock("gone", "external", "https://x.test/dead.png")],
      counters,
    );
    expect(blocks[0].content).toMatchObject({ blobPath: "assets/notion/p/ok.png" });
    expect(blocks[1].content).toMatchObject({ blobPath: null, externalUrl: "https://x.test/dead.png" });
    expect(counters.imagesCopied).toBe(1);
    expect(counters.failedImages).toHaveLength(1);
  });

  it("노션에 올린 사진이 실패하거나 사진 저장소에 문제가 있으면 던진다(그 글을 다음 동기화에서 다시 한다)", async () => {
    await expect(
      normalizeBlocks("p", [imageBlock("f", "file", "https://s3.test/dead.png")], { imagesCopied: 0 }),
    ).rejects.toThrow("원본 파일이 열리지 않아요");
    await expect(
      normalizeBlocks("p", [imageBlock("s", "external", "https://x.test/storage-down.png")], { imagesCopied: 0 }),
    ).rejects.toThrow("Supabase");
  });
});
