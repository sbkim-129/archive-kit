import { notFound } from "next/navigation";
import { ASSET_LIBRARY_PREFIX, fileUrl, postPath } from "@/config/paths";
import { readJson } from "@/lib/storage/data-store";
import { listAssetFolder } from "@/lib/storage/assets";
import { readSiteIndex } from "@/lib/site-index";
import { requireAdminPage } from "@/lib/auth/guard";
import type { PostDocument } from "@/lib/notion/types";
import { resolvePostId } from "@/lib/notion/id";
import { readLayoutDocument } from "@/lib/decor";
import { PostEditor } from "./PostEditor";

export default async function PostEditPage({ params }: { params: Promise<{ postId: string }> }) {
  await requireAdminPage();

  const { postId: rawPostId } = await params;
  const index = await readSiteIndex();
  const postId = index ? resolvePostId(index, rawPostId) : null;
  const post = postId ? index?.posts[postId] : null;
  if (!postId || !post) notFound();

  const doc = await readJson<PostDocument>(postPath(postId));
  if (!doc) notFound();

  const [postLayout, pairLayout, assets] = await Promise.all([
    readLayoutDocument("post", postId),
    post.pairId ? readLayoutDocument("pair", post.pairId) : Promise.resolve(null),
    listAssetFolder(ASSET_LIBRARY_PREFIX),
  ]);

  return (
    <PostEditor
      post={post}
      postId={postId}
      blocks={doc.blocks}
      initialLayout={postLayout}
      parentTheme={pairLayout?.theme}
      assets={assets.map((a) => ({ pathname: a.pathname, url: fileUrl(a.pathname) }))}
      allPairs={Object.values(index?.pairs ?? {})}
      allPosts={Object.values(index?.posts ?? {})}
    />
  );
}
