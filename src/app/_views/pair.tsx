import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { readSiteIndex } from "@/lib/site-index";
import type { VisitorAccess } from "@/lib/auth/access";
import { resolvePairId } from "@/lib/notion/id";
import { isListableForVisitor } from "@/lib/notion/visibility";
import { readLayoutDocument, readSiteSettings } from "@/lib/decor";
import { resolveTabStyle } from "@/lib/layout/page-tabs";
import { mergeThemes } from "@/lib/layout/merge-theme";
import { contentMaxWidth } from "@/lib/layout/page-layout";
import { PairContent } from "@/app/pairs/[pairId]/PairContent";
import { pairHref } from "@/lib/pairs/slug";
import { fileUrl } from "@/config/paths";
import { PageShell, siteIcons, siteTitleOf } from "./PageShell";

export async function pairMetadata(rawPairId: string): Promise<Metadata> {
  const [index, settings] = await Promise.all([readSiteIndex(), readSiteSettings()]);
  const pairId = index ? resolvePairId(index, rawPairId) : null;
  const pair = pairId ? index?.pairs[pairId] : null;
  const siteTitle = siteTitleOf(settings);
  const icons = siteIcons(settings);
  if (!pairId || !pair) return { title: siteTitle, icons };

  const pairLayout = await readLayoutDocument("pair", pairId);
  const og = mergeThemes(pairLayout.theme).og ?? {};
  const title = og.title || pair.name;
  const description =
    og.description || [pair.userCharacter, pair.partnerCharacter].filter(Boolean).join(" · ") || undefined;
  const image = og.imagePath ? fileUrl(og.imagePath) : pair.coverPath ? fileUrl(pair.coverPath) : undefined;
  return {
    title: `${title} · ${siteTitle}`,
    description,
    icons,
    openGraph: { title, description, images: image ? [image] : undefined },
  };
}

/** 페어 화면. 방문자용(미리 만듦)과 로그인용(요청마다, /live/pairs/...)이 같이 쓴다. */
export async function PairView({ rawPairId, access }: { rawPairId: string; access: VisitorAccess }) {
  const { admin } = access;
  const index = await readSiteIndex();
  const pairId = index ? resolvePairId(index, rawPairId) : null;
  const pair = pairId ? index?.pairs[pairId] : null;
  if (!pairId || !pair) notFound();
  // 주소 이름을 정해 둔 페어는 원래 ID 주소로 들어와도 주소 이름 주소로 옮겨서, 주소창에 보기 좋은 주소가 남게 한다.
  if (pair.slug && rawPairId.toLowerCase() !== pair.slug) redirect(pairHref(pair));

  const everyPost = Object.values(index?.posts ?? {});
  const everyVisiblePost = admin ? everyPost : everyPost.filter(isListableForVisitor);
  const everyPair = Object.values(index?.pairs ?? {});

  const [pairLayout, siteSettings] = await Promise.all([
    readLayoutDocument("pair", pairId),
    readSiteSettings(),
  ]);
  const theme = mergeThemes(pairLayout.theme);

  return (
    <PageShell
      page="pair"
      pairId={pairId}
      theme={theme}
      siteSettings={siteSettings}
      admin={admin}
      crumbs={[{ label: pair.name }]}
      editHref={`/pairs/${pairId}/edit`}
      themeHref={`/pairs/${pairId}/edit/theme`}
    >
      <main className="pa-main px-6 py-16 sm:px-12">
        <div className="mx-auto" style={{ maxWidth: contentMaxWidth(pairLayout.pageLayout) }}>
          <PairContent
            pairId={pairId}
            allPairs={everyPair}
            allPosts={everyVisiblePost}
            admin={admin}
            items={pairLayout.items}
            pageTabs={pairLayout.pageTabs}
            pageLayout={pairLayout.pageLayout}
            windowTitle={pair.name}
            tabVariant={resolveTabStyle(pairLayout.pageTabs?.style, theme)}
          />
        </div>
      </main>
    </PageShell>
  );
}
