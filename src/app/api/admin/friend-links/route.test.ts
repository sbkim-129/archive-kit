import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SiteSettings } from "@/lib/decor";

let stored: SiteSettings = {};
const copyFriendLinkPreview = vi.fn();

vi.mock("@/lib/auth/guard", () => ({ denyUnlessAdmin: async () => null }));
vi.mock("@/lib/decor", () => ({
  readSiteSettings: async () => stored,
  writeSiteSettings: async (next: SiteSettings) => {
    stored = next;
  },
}));
vi.mock("@/lib/sync/copy-image", () => ({
  copyFriendLinkPreview: (...args: unknown[]) => copyFriendLinkPreview(...args),
}));

const { PATCH } = await import("./route");

function patch(body: unknown) {
  return PATCH(
    new Request("http://x/api/admin/friend-links", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("친구 링크 수정(PATCH)", () => {
  beforeEach(() => {
    stored = {
      siteTitle: "그대로",
      friendLinks: [
        { id: "a", name: "가", url: "https://a.com/", imagePath: "assets/library/friend-links/a.png" },
        { id: "b", name: "나", url: "https://b.com/" },
      ],
    };
    copyFriendLinkPreview.mockReset();
  });

  it("이미지 주소를 넣으면 사진 저장소에 복사해 바꾸고, 다른 링크·설정은 그대로 둔다", async () => {
    copyFriendLinkPreview.mockResolvedValue({ blobPath: "assets/library/friend-links/b-v1.png" });
    const res = await patch({ id: "b", name: "  ", imageUrl: "https://cdn.b.com/me.png" });
    expect(res.status).toBe(200);
    expect(copyFriendLinkPreview).toHaveBeenCalledWith(expect.stringMatching(/^b-/), "https://cdn.b.com/me.png");
    expect(stored.friendLinks?.[1]).toMatchObject({ id: "b", name: "나", imagePath: "assets/library/friend-links/b-v1.png" });
    expect(stored.friendLinks?.[0]).toMatchObject({ id: "a", imagePath: "assets/library/friend-links/a.png" });
    expect(stored.siteTitle).toBe("그대로");
  });

  it("이름만 바꾸면 이미지는 건드리지 않는다", async () => {
    const res = await patch({ id: "a", name: "새 이름", imageUrl: "" });
    expect(res.status).toBe(200);
    expect(copyFriendLinkPreview).not.toHaveBeenCalled();
    expect(stored.friendLinks?.[0]).toMatchObject({ name: "새 이름", imagePath: "assets/library/friend-links/a.png" });
  });

  it("그림을 못 받으면 저장하지 않고 알려준다", async () => {
    copyFriendLinkPreview.mockRejectedValue(new Error("403"));
    const before = structuredClone(stored);
    const res = await patch({ id: "a", imageUrl: "https://nope.com/x.png" });
    expect(res.status).toBe(400);
    expect(stored).toEqual(before);
  });

  it("이미지 빼기", async () => {
    const res = await patch({ id: "a", removeImage: true });
    expect(res.status).toBe(200);
    expect(stored.friendLinks?.[0].imagePath).toBeUndefined();
  });

  it("링크 주소를 바꾼다(https:// 없으면 붙여서)", async () => {
    const res = await patch({ id: "a", url: "new.a.com/home" });
    expect(res.status).toBe(200);
    expect(stored.friendLinks?.[0]).toMatchObject({ url: "https://new.a.com/home", name: "가" });
  });

  it("없는 링크면 404", async () => {
    const res = await patch({ id: "zzz", name: "x" });
    expect(res.status).toBe(404);
  });
});
