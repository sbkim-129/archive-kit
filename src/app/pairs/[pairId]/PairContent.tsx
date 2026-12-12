import type { SyncedPair, SyncedPostSummary } from "@/lib/notion/types";
import type { LayoutItem, PageLayout, PageTabs, PageTabStyle } from "@/lib/layout/types";
import { TabbedCanvas } from "@/components/canvas/TabbedCanvas";

export function PairContent({
  pairId,
  allPairs,
  allPosts,
  admin,
  items,
  pageTabs,
  pageLayout,
  tabVariant,
  windowTitle,
}: {
  pairId: string;
  /** 위젯(페어 바로가기 등)이 참고할 전체 페어·글 목록. */
  allPairs: SyncedPair[];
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
      widgetData={{ pairs: allPairs, posts: allPosts, admin, currentPairId: pairId }}
    />
  );
}
