import { notFound } from "next/navigation";
import { readSiteIndex } from "@/lib/site-index";
import { requireAdminPage } from "@/lib/auth/guard";
import { resolvePostId } from "@/lib/notion/id";
import { readLayoutDocument } from "@/lib/decor";
import { buildThemeSources } from "@/lib/layout/theme-sources";
import { ThemeEditor, type ScopeTab } from "@/components/editor/ThemeEditorScreen";

export default async function PostThemeEditPage({ params }: { params: Promise<{ postId: string }> }) {
  await requireAdminPage();

  const { postId: rawPostId } = await params;
  const index = await readSiteIndex();
  const postId = index ? resolvePostId(index, rawPostId) : null;
  const post = postId ? index?.posts[postId] : null;
  if (!postId || !post) notFound();

  const pair = post.pairId ? index?.pairs[post.pairId] : null;

  const [postLayout, pairLayout] = await Promise.all([
    readLayoutDocument("post", postId),
    pair ? readLayoutDocument("pair", pair.id) : Promise.resolve(null),
  ]);
  const themeSources = buildThemeSources(index, { scope: "post", targetId: postId });

  const scopeTabs: ScopeTab[] = [
    { label: "홈", href: "/edit/theme" },
    pair ? { label: `페어: ${pair.name}`, href: `/pairs/${pair.id}/edit/theme` } : { label: "페어" },
    { label: `글: ${post.title || "(제목 없음)"}`, active: true },
  ];

  return (
    <ThemeEditor
      scope="post"
      targetId={postId}
      scopeTabs={scopeTabs}
      fullDoc={postLayout}
      parentTheme={pairLayout?.theme}
      parentLabel={pair ? `페어(${pair.name})` : undefined}
      saveName={`글 - ${post.title || "(제목 없음)"}`}
      themeSources={themeSources}
      introText={
        <>
          여기서 정한 값은 <strong className="text-[var(--tool-ink)]">이 글에만</strong> 적용돼요. 따로 정하지 않은 항목은{" "}
          {pair ? "이 글이 속한 페어의 테마를" : "미니멀 기본값을"} 따라가요. 위 탭으로 다른 단계로 바로 이동할 수 있어요.
        </>
      }
      backHref={`/posts/${postId}/edit`}
    />
  );
}
