import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { readSiteIndex } from "@/lib/site-index";
import { readPostDocCached } from "@/lib/storage/post-cache";
import type { VisitorAccess } from "@/lib/auth/access";
import { isListableForVisitor } from "@/lib/notion/visibility";
import { VISIBILITY } from "@/config/notion";
import { resolvePostId } from "@/lib/notion/id";
import { readLayoutDocument, readSiteSettings } from "@/lib/decor";
import { mergeThemes } from "@/lib/layout/merge-theme";
import { CONTENT_WIDTH_PX } from "@/lib/layout/types";
import type { Crumb } from "@/components/site/SiteHeader";
import { PostContentCanvas } from "@/components/post/PostContentCanvas";
import { PostPrevNextNav } from "@/components/post/PostPrevNextNav";
import { PasswordGate } from "@/app/posts/[postId]/PasswordGate";
import { pairHref } from "@/lib/pairs/slug";
import { fileUrl } from "@/config/paths";
import { PageShell, siteIcons, siteTitleOf } from "./PageShell";

/**
 * 비공개·비밀번호 글은 링크만 붙여넣어도(카카오톡·디스코드 미리보기 봇 등) 제목·내용이
 * 새어나가면 안 된다. 그 봇은 방문자와 똑같이 익명 요청을 보내므로, 여기서도 페이지
 * 본문과 똑같은 공개 범위 검사를 그대로 반복한다(page 컴포넌트와 별도로 호출되기 때문).
 */
export async function postMetadata(rawPostId: string, access: VisitorAccess): Promise<Metadata> {
  const { admin } = access;
  const [index, settings] = await Promise.all([readSiteIndex(), readSiteSettings()]);
  const postId = index ? resolvePostId(index, rawPostId) : null;
  const post = postId ? index?.posts[postId] : null;
  const siteTitle = siteTitleOf(settings);
  const icons = siteIcons(settings);

  if (!postId || !post || (post.hidden && !admin)) {
    return { title: siteTitle, icons };
  }

  const openToPublic =
    admin || post.visibility === VISIBILITY.public || (post.visibility === VISIBILITY.password && access.viewer);
  if (!openToPublic) {
    return { title: `비공개 글 · ${siteTitle}`, icons };
  }

  const postLayout = await readLayoutDocument("post", postId);
  const og = mergeThemes(postLayout.theme).og ?? {};
  const title = og.title || post.title || "(제목 없음)";
  const description = og.description || post.summary || undefined;
  const image = og.imagePath ? fileUrl(og.imagePath) : post.coverPath ? fileUrl(post.coverPath) : undefined;
  return {
    title: `${title} · ${siteTitle}`,
    description,
    icons,
    openGraph: { title, description, images: image ? [image] : undefined },
  };
}

/** 글 화면. 방문자용(미리 만듦)과 로그인용(요청마다, /live/posts/...)이 같이 쓴다. */
export async function PostView({ rawPostId, access }: { rawPostId: string; access: VisitorAccess }) {
  const { admin } = access;
  const index = await readSiteIndex();
  const postId = index ? resolvePostId(index, rawPostId) : null;
  const post = postId ? index?.posts[postId] : null;

  if (!postId || !post || (post.hidden && !admin)) {
    notFound();
  }

  if (post.visibility !== VISIBILITY.public && !admin) {
    if (post.visibility === VISIBILITY.password) {
      // 미리 만드는 방문자용 페이지에는 입력창만 들어간다. 비밀번호를 맞히면 쿠키가 생기고,
      // 그다음부터는 next.config.ts의 rewrites가 이 주소를 /live/posts/...로 보내 본문이 보인다.
      if (!access.viewer) return <PasswordGate />;
    } else {
      notFound();
    }
  }

  const doc = await readPostDocCached(postId);
  if (!doc) notFound();

  const [postLayout, pairLayout, siteSettings] = await Promise.all([
    readLayoutDocument("post", postId),
    // 글 테마에서 비운 항목은 이 글이 속한 페어의 테마를 따른다.
    post.pairId ? readLayoutDocument("pair", post.pairId) : Promise.resolve(null),
    readSiteSettings(),
  ]);
  const theme = mergeThemes(postLayout.theme, pairLayout?.theme);

  const allPairs = Object.values(index?.pairs ?? {});
  const allPostsList = Object.values(index?.posts ?? {});
  const visiblePosts = admin ? allPostsList : allPostsList.filter(isListableForVisitor);
  const pair = post.pairId ? index?.pairs[post.pairId] : null;

  const crumbs: Crumb[] = [
    ...(pair ? [{ label: pair.name, href: pairHref(pair) }] : []),
    { label: post.title || "(제목 없음)" },
  ];

  // 이전글/다음글은 같은 페어 안에서, 날짜순으로 이어서 읽을 수 있게 한다.
  const pairPosts = pair
    ? visiblePosts.filter((p) => p.pairId === pair.id).sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
    : [];
  const postIndex = pairPosts.findIndex((p) => p.id === postId);
  const prevPost = postIndex > 0 ? pairPosts[postIndex - 1] : null;
  const nextPost = postIndex >= 0 && postIndex < pairPosts.length - 1 ? pairPosts[postIndex + 1] : null;

  return (
    <PageShell
      page="post"
      postId={postId}
      pairId={post.pairId ?? undefined}
      theme={theme}
      siteSettings={siteSettings}
      admin={admin}
      crumbs={crumbs}
      editHref={`/posts/${postId}/edit`}
      themeHref={`/posts/${postId}/edit/theme`}
    >
      <article className="pa-main px-6 py-16">
        <div className="mx-auto" style={{ maxWidth: CONTENT_WIDTH_PX[theme.contentWidth ?? "standard"] }}>
          <header className="pa-post-header mb-10">
            <h1 className="pa-post-title text-3xl font-semibold" style={{ color: "var(--pa-ink)" }}>
              {post.title || "(제목 없음)"}
            </h1>
            <div className="pa-post-meta mt-2 text-sm text-[var(--pa-ink-muted)]">
              {[post.date, post.kind].filter(Boolean).join(" · ")}
            </div>
          </header>
          <PostContentCanvas
            blocks={doc.blocks}
            items={postLayout.items}
            blockSettings={postLayout.blockSettings}
            widgetData={{ pairs: allPairs, posts: visiblePosts, admin, currentPostId: postId }}
          />
          <PostPrevNextNav prev={prevPost} next={nextPost} />
        </div>
      </article>
    </PageShell>
  );
}
