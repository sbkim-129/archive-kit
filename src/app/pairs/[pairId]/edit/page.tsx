import { notFound } from "next/navigation";
import { ASSET_LIBRARY_PREFIX, fileUrl } from "@/config/paths";
import { listAssetFolder } from "@/lib/storage/assets";
import { readSiteIndex } from "@/lib/site-index";
import { requireAdminPage } from "@/lib/auth/guard";
import { resolvePairId } from "@/lib/notion/id";
import { readLayoutDocument, readLayoutTemplates } from "@/lib/decor";
import { pairHref } from "@/lib/pairs/slug";
import { PageEditor } from "@/components/editor/PageEditor";
import { PairSlugField } from "@/components/editor/PairSlugField";

export default async function PairEditPage({ params }: { params: Promise<{ pairId: string }> }) {
  await requireAdminPage();

  const { pairId: rawPairId } = await params;
  const index = await readSiteIndex();
  const pairId = index ? resolvePairId(index, rawPairId) : null;
  const pair = pairId ? index?.pairs[pairId] : null;
  if (!pairId || !pair) notFound();

  const allPosts = Object.values(index?.posts ?? {});
  const allPairs = Object.values(index?.pairs ?? {});

  const [pairLayout, assets, layoutTemplates] = await Promise.all([
    readLayoutDocument("pair", pairId),
    listAssetFolder(ASSET_LIBRARY_PREFIX),
    readLayoutTemplates(),
  ]);

  return (
    <PageEditor
      target={{
        scope: "pair",
        targetId: pair.id,
        title: pair.name,
        saveName: `페어 - ${pair.name}`,
        exitHref: pairHref(pair),
        themeEditorHref: `/pairs/${pair.id}/edit/theme`,
        defaultMainLabel: "소개",
      }}
      headerExtra={<PairSlugField pairId={pair.id} initialSlug={pair.slug ?? null} />}
      allPairs={allPairs}
      allPosts={allPosts}
      layoutTemplates={layoutTemplates}
      initialLayout={pairLayout}
      assets={assets.map((a) => ({ pathname: a.pathname, url: fileUrl(a.pathname) }))}
    />
  );
}
