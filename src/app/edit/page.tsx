import { ASSET_LIBRARY_PREFIX, fileUrl } from "@/config/paths";
import { listAssetFolder } from "@/lib/storage/assets";
import { readSiteIndex } from "@/lib/site-index";
import { requireAdminPage } from "@/lib/auth/guard";
import { readLayoutDocument, readLayoutTemplates } from "@/lib/decor";
import { PageEditor } from "@/components/editor/PageEditor";

export default async function HomeEditPage() {
  await requireAdminPage();

  const [index, homeLayout, assets, layoutTemplates] = await Promise.all([
    readSiteIndex(),
    readLayoutDocument("home", ""),
    listAssetFolder(ASSET_LIBRARY_PREFIX),
    readLayoutTemplates(),
  ]);

  return (
    <PageEditor
      target={{
        scope: "home",
        targetId: "",
        title: "홈",
        saveName: "홈",
        exitHref: "/",
        themeEditorHref: "/edit/theme",
        defaultMainLabel: "홈",
      }}
      allPairs={Object.values(index?.pairs ?? {})}
      allPosts={Object.values(index?.posts ?? {})}
      layoutTemplates={layoutTemplates}
      initialLayout={homeLayout}
      assets={assets.map((a) => ({ pathname: a.pathname, url: fileUrl(a.pathname) }))}
    />
  );
}
