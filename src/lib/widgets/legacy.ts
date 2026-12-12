import type { LayoutDocument, LayoutItem } from "@/lib/layout/types";

/**
 * 합쳐진 옛 위젯을 새 위젯으로 바꿔 읽는다(리팩토링 R4-나). 저장된 꾸미기를 고쳐 쓰지 않고, 읽을 때마다
 * 여기서 새 위젯 모양으로 바꿔서 화면과 편집기에 넘긴다 — 편집 화면에서 저장하면 그때 새 모양으로 저장된다.
 *
 *   페어 바로가기(pairLink)·페어 정보(pairInfo)·프로필(profile) → 페어 프로필(pairProfile)
 *   페어 글 목록(pairPostList)·최근 기록(homeRecentPosts)       → 글 목록(postList)
 *   폴라로이드(polaroid): 직접 넣은 사진 → 사진(photo) / 글 커버 자동 → 글 목록(postList)의 폴라로이드 모양
 *
 * 옛 위젯이 "안 정했을 때 쓰던 기본값"이 새 위젯의 기본값과 다른 곳은 값을 직접 채워서 예전 모습을 지킨다.
 * 같은 모습으로 못 옮기는 부분(프로필의 글자 줄, 폴라로이드 틀 두께 등)은 docs/DECISIONS.md 2026-11-14 항목 참고.
 */

type Config = Record<string, unknown>;

/** 카드 모양을 따로 고르지 않았는지(기본 카드). */
function usesDefaultCard(config: Config): boolean {
  return !config.cardDesign || config.cardDesign === "default";
}

const CONVERTERS: Record<string, (config: Config) => { widgetType: string; config: Config }> = {
  // 예전엔 사진을 켜야 보였고(기본 카드일 때), 늘 그 페어 페이지로 가는 링크였다.
  pairLink: (config) => ({
    widgetType: "pairProfile",
    config: {
      ...config,
      style: "card",
      ...(usesDefaultCard(config) ? { imageHidden: config.imageHidden ?? true } : {}),
    },
  }),

  // 모양(표·2단·가운데 소개·타일·시트)을 그대로 옮긴다. 예전엔 눌러도 이동하지 않았다.
  pairInfo: (config) => {
    const { layout, ...rest } = config;
    return { widgetType: "pairProfile", config: { ...rest, style: layout ?? "table", link: false } };
  },

  // 가장 가까운 "카드" 모양으로. 예전엔 눌러도 이동하지 않았다.
  // (글자 줄이 달라진다: 예전 "캐릭터 · 관계 · 키워드" → 카드의 "페어 이름 · 캐릭터")
  profile: (config) => ({
    widgetType: "pairProfile",
    config: {
      ...config,
      style: "card",
      link: false,
      ...(usesDefaultCard(config) ? { imageHidden: config.imageHidden ?? true } : {}),
    },
  }),

  // 기본 모양 "리스트"는 새 위젯의 "종류 탭 목록"과 같은 것이다.
  pairPostList: (config) => {
    const { pairId, template, ...rest } = config;
    return {
      widgetType: "postList",
      config: {
        ...rest,
        pairScope: typeof pairId === "string" ? pairId : "",
        template: !template || template === "list" ? "kindTabs" : template,
      },
    };
  },

  // 모든 페어의 글에서 고르고, 맨 위 제목 "최근 기록"을 그대로 둔다.
  // (예전 위젯은 config.limit을 쓰지 않았다 — 개수는 filter.limit이 정한다.)
  homeRecentPosts: (config) => {
    const { limit: _unused, ...rest } = config;
    void _unused;
    return {
      widgetType: "postList",
      config: {
        ...rest,
        pairScope: "all",
        template: config.template ?? "list",
        filter: config.filter ?? { sortOrder: "desc", limit: 10 },
        title: "최근 기록",
      },
    };
  },

  polaroid: (config) => {
    const { mode, entries, filter, tileWidthPercent, ...rest } = config;
    if (mode === "manual") {
      const photos = (Array.isArray(entries) ? entries : []).map((entry) => {
        const { date, ...photo } = entry as Config;
        return typeof date === "string" && date ? { ...photo, caption: date } : photo;
      });
      return {
        widgetType: "photo",
        config: {
          ...rest,
          entries: photos,
          frame: "polaroid",
          aspect: "square",
          imageFit: config.imageFit ?? "cover",
          layout: "row",
          tileWidthPercent: tileWidthPercent ?? 24,
          // 예전 폴라로이드는 늘 번갈아 살짝 기울어 있었다.
          tilt: true,
        },
      };
    }
    return {
      widgetType: "postList",
      config: { ...rest, pairScope: "all", template: "polaroid", filter: filter ?? { sortOrder: "desc" } },
    };
  },
};

/** 옛 위젯 타입 이름들. */
export const LEGACY_WIDGET_TYPES = Object.keys(CONVERTERS);

/** 옛 위젯이면 새 위젯으로 바꾼 아이템을, 아니면 받은 아이템 그대로 돌려준다. 자리·크기·id는 그대로다. */
export function upgradeLegacyItem(item: LayoutItem): LayoutItem {
  if (item.kind !== "widget") return item;
  const convert = CONVERTERS[item.widgetType as string];
  if (!convert) return item;
  const next = convert(item.config ?? {});
  return { ...item, widgetType: next.widgetType, config: next.config } as LayoutItem;
}

function upgradeItems(items: LayoutItem[]): LayoutItem[] {
  const next = items.map(upgradeLegacyItem);
  return next.some((item, i) => item !== items[i]) ? next : items;
}

/** 문서 안(첫 탭과 나머지 탭)의 옛 위젯을 모두 새 위젯으로. 바꿀 게 없으면 받은 문서 그대로. */
export function upgradeLegacyWidgets(doc: LayoutDocument): LayoutDocument {
  const items = upgradeItems(doc.items);
  const tabs = doc.pageTabs?.tabs.map((tab) => {
    const tabItems = upgradeItems(tab.items);
    return tabItems === tab.items ? tab : { ...tab, items: tabItems };
  });
  const tabsChanged = Boolean(tabs && doc.pageTabs && tabs.some((tab, i) => tab !== doc.pageTabs!.tabs[i]));
  if (items === doc.items && !tabsChanged) return doc;
  return {
    ...doc,
    items,
    ...(doc.pageTabs && tabs ? { pageTabs: { ...doc.pageTabs, tabs } } : {}),
  };
}
