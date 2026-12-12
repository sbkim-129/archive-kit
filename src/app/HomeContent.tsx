import type { SyncedPair, SyncedPostSummary } from "@/lib/notion/types";
import type { LayoutItem, PageLayout, PageTabs, PageTabStyle } from "@/lib/layout/types";
import { TabbedCanvas } from "@/components/canvas/TabbedCanvas";

export function HomeContent({
  pairs,
  allPosts,
  admin,
  items,
  pageTabs,
  pageLayout,
  tabVariant,
  windowTitle,
}: {
  pairs: SyncedPair[];
  allPosts: SyncedPostSummary[];
  admin: boolean;
  items: LayoutItem[];
  pageTabs?: PageTabs;
  pageLayout?: PageLayout;
  /** 한 화면 바탕화면 "창" 제목 줄 기본 글. */
  windowTitle?: string;
  tabVariant: Exclude<PageTabStyle, "auto">;
}) {
  return (
    <TabbedCanvas
      items={items}
      pageTabs={pageTabs}
      pageLayout={pageLayout}
      windowTitle={windowTitle}
      variant={tabVariant}
      widgetData={{ pairs, posts: allPosts, admin }}
    />
  );
}
