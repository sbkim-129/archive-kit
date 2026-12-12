import type { Metadata } from "next";
import { readSiteIndex } from "@/lib/site-index";
import type { VisitorAccess } from "@/lib/auth/access";
import { isListableForVisitor } from "@/lib/notion/visibility";
import { readLayoutDocument, readSiteSettings } from "@/lib/decor";
import { resolveTabStyle } from "@/lib/layout/page-tabs";
import { mergeThemes } from "@/lib/layout/merge-theme";
import { contentMaxWidth } from "@/lib/layout/page-layout";
import { HomeContent } from "@/app/HomeContent";
import { fileUrl } from "@/config/paths";
import { PageShell, siteIcons, siteTitleOf } from "./PageShell";

// readSiteSettings/readLayoutDocument는 react cache로 감싸져 있어서, 아래 컴포넌트 안에서
// 또 불러도 이 요청 안에서는 저장소를 한 번만 부른다.
export async function homeMetadata(): Promise<Metadata> {
  const [settings, homeLayout] = await Promise.all([readSiteSettings(), readLayoutDocument("home", "")]);
  const og = mergeThemes(homeLayout.theme).og ?? {};
  const title = og.title || siteTitleOf(settings);
  const description = og.description || "AI 캐릭터 채팅 로그와 페어별 서사를 보관하는 개인용 아카이브";
  const image = og.imagePath ? fileUrl(og.imagePath) : undefined;
  return {
    title,
    description,
    icons: siteIcons(settings),
    openGraph: { title, description, images: image ? [image] : undefined },
  };
}

/** 홈 화면. 방문자용(미리 만듦, app/page.tsx)과 로그인용(요청마다, app/live/page.tsx)이 같이 쓴다. */
export async function HomeView({ access }: { access: VisitorAccess }) {
  const { admin } = access;
  const [index, homeLayout, siteSettings] = await Promise.all([
    readSiteIndex(),
    readLayoutDocument("home", ""),
    readSiteSettings(),
  ]);

  const pairs = Object.values(index?.pairs ?? {});
  const allPosts = Object.values(index?.posts ?? {});
  const visiblePosts = admin ? allPosts : allPosts.filter(isListableForVisitor);

  const theme = mergeThemes(homeLayout.theme);

  return (
    <PageShell page="home" theme={theme} siteSettings={siteSettings} admin={admin} editHref="/edit" themeHref="/edit/theme">
      <main className="pa-main px-6 py-16 sm:px-12">
        <div className="mx-auto" style={{ maxWidth: contentMaxWidth(homeLayout.pageLayout) }}>
          <HomeContent
            pairs={pairs}
            allPosts={visiblePosts}
            admin={admin}
            items={homeLayout.items}
            pageTabs={homeLayout.pageTabs}
            pageLayout={homeLayout.pageLayout}
            windowTitle={siteTitleOf(siteSettings)}
            tabVariant={resolveTabStyle(homeLayout.pageTabs?.style, theme)}
          />
        </div>
      </main>
    </PageShell>
  );
}
