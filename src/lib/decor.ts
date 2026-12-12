import { cache } from "react";
import { cachedRead, clearCache } from "@/lib/cache/data-cache";
import type { LayoutDocument, LayoutScope, MyLayoutTemplate } from "@/lib/layout/types";
import type { MusicPlaylistSettings } from "@/lib/widgets/music";
import { defaultCoreItems } from "@/lib/widgets/default-layout";
import { normalizeLayoutDocument } from "@/lib/layout/document";
import { refreshPublicPages } from "@/lib/cache/pages";
import { readDecorRow, writeDecorRow } from "@/lib/storage/decor-store";

/**
 * 꾸미기 데이터(홈·페어·글의 배치와 테마, 내 템플릿, 페어 주소 이름, 사이트 설정). Supabase decor 표에 저장한다.
 * 노션 꾸미기 DB는 2026-09에 이사를 마친 뒤로 더 쓰지 않는다(예전 사본으로만 남아 있음).
 */

/**
 * 꾸미기 한 줄의 종류. 홈·페어·글은 LayoutScope와 같은 이름이다.
 * (decor 표에는 "viewPreset" 줄도 남아 있다 — 뷰 프리셋 기능은 2026-11에 없앴고, 저장된 것은 지우지 않고 그대로 둔 사본이다. 매일 백업에도 계속 담긴다.)
 */
type DecorScope = LayoutScope | "siteSettings" | "layoutTemplate" | "pairSlugs";

const DECOR_CACHE_TAG = "decor";

/**
 * 읽은 결과를 서버 캐시에 두고, 저장할 때마다 비운다(1시간은 혹시 빠진 경우의 안전망).
 * 저장된 게 없으면 null — 기본값은 부르는 쪽에서 채운다.
 */
const fetchDecorJsonCached = cachedRead(
  async (scope: DecorScope, targetId: string): Promise<unknown> => readDecorRow(scope, targetId),
  "decor-json",
  DECOR_CACHE_TAG,
);

async function readDecorJson<T>(scope: DecorScope, targetId: string, fallback: T): Promise<T> {
  const value = await fetchDecorJsonCached(scope, targetId);
  return value === null ? fallback : (value as T);
}

/** 저장 뒤에는 꾸미기 캐시와 미리 만든 방문자 페이지를 한 번에 비워서 바로 반영되게 한다. */
async function writeDecorJson(scope: DecorScope, targetId: string, name: string, data: unknown): Promise<void> {
  await writeDecorRow({ scope, target_id: targetId, name, data });
  clearCache(DECOR_CACHE_TAG);
  refreshPublicPages();
}

/**
 * generateMetadata(오픈 그래프·파비콘)와 페이지 컴포넌트 양쪽에서 같은 요청 안에 부를 수 있어서,
 * react cache로 감싸 저장소 호출을 한 번만 하게 한다.
 */
export const readLayoutDocument = cache(async (scope: LayoutScope, targetId: string): Promise<LayoutDocument> => {
  const stored = await readDecorJson<Partial<LayoutDocument>>(scope, targetId, {});
  // 빠진 칸 채우기·옛 모양 바꾸기는 한곳에서(lib/layout/document.ts). 저장된 적이 없으면 기본 배치.
  return normalizeLayoutDocument(stored, () => defaultCoreItems(scope));
});

export async function writeLayoutDocument(
  scope: LayoutScope,
  targetId: string,
  name: string,
  doc: LayoutDocument,
): Promise<void> {
  await writeDecorJson(scope, targetId, name, doc);
}

/** "내 템플릿"(직접 짠 칸 모양) — 한 행에 배열 전체(대상 비움). docs/features/page-types.md */
export async function readLayoutTemplates(): Promise<MyLayoutTemplate[]> {
  return readDecorJson<MyLayoutTemplate[]>("layoutTemplate", "", []);
}

export async function writeLayoutTemplates(templates: MyLayoutTemplate[]): Promise<void> {
  await writeDecorJson("layoutTemplate", "", "내 칸 템플릿", templates);
}

/** 페어 주소 이름 {페어 ID: 주소 이름} — 한 행(대상 비움). src/lib/pairs/slug.ts */
export async function readPairSlugs(): Promise<Record<string, string>> {
  return readDecorJson<Record<string, string>>("pairSlugs", "", {});
}

export async function writePairSlugs(slugs: Record<string, string>): Promise<void> {
  await writeDecorJson("pairSlugs", "", "페어 주소 이름", slugs);
}

/** 네비게이션 "친구" 메뉴에 보여주는 외부 링크 카드. */
export interface FriendLink {
  id: string;
  name: string;
  url: string;
  /** 추가할 때 그 주소의 오픈 그래프 이미지를 가져와 사진 저장소에 복사해둔 경로. 없을 수도 있다. */
  imagePath?: string;
  description?: string;
}

/** 네비게이션 오른쪽의 작은 뮤직 플레이어. */
/**
 * 네비게이션 오른쪽 뮤직 플레이어. 뮤직 플레이어 위젯과 같은 곡 목록·디자인 설정을 쓰고,
 * 누르면 드롭다운으로 그 디자인이 펼쳐진다. 예전 한 곡짜리 설정(url/title)도 그대로 읽힌다.
 * 디자인을 비우면 심플한 재생 버튼.
 */
export type NavMusicSetting = MusicPlaylistSettings;

/** 홈·페어·글 어디서나 보이는 사이트 전역 설정(대상 비움). 페이지별 테마와 달리 하나뿐이다. */
export interface SiteSettings {
  /** 비우면 "페어 아카이브". 헤더 왼쪽에 사이트 이름으로 보인다. */
  siteTitle?: string;
  /** 비우면 기본 favicon.ico를 쓴다. */
  faviconPath?: string;
  /** 네비게이션 "친구" 드롭다운에 보여줄 외부 링크 목록. */
  friendLinks?: FriendLink[];
  /** 네비게이션 오른쪽 뮤직 플레이어. 비우면 안 보인다. */
  navMusic?: NavMusicSetting;
  /** 네비게이션 오른쪽의 장식용 아스키아트 텍스트. 비우면 안 보인다. */
  navAsciiArt?: string;
}

/**
 * 홈/페어/글 페이지와 루트 레이아웃(파비콘) 양쪽에서 한 요청 안에 여러 번 부를 수 있어서,
 * react cache로 감싸 같은 요청 안에서는 저장소를 한 번만 부르게 한다.
 */
export const readSiteSettings = cache(async (): Promise<SiteSettings> => {
  return readDecorJson<SiteSettings>("siteSettings", "", {});
});

export async function writeSiteSettings(settings: SiteSettings): Promise<void> {
  await writeDecorJson("siteSettings", "", "사이트 설정", settings);
}
