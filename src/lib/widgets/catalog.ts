import type { LayoutScope, WidgetType } from "@/lib/layout/types";
import type { WidgetMeta } from "./types";
import type { PairProfileConfig } from "@/components/widgets/PairProfileWidget";
import type { DdayConfig } from "@/components/widgets/DdayWidget";
import type { QuoteConfig } from "@/components/widgets/QuoteWidget";
import type { CalendarConfig } from "@/components/widgets/CalendarWidget";
import type { NoteConfig } from "@/components/widgets/NoteWidget";
import type { GuestbookConfig } from "@/components/widgets/GuestbookWidget";
import type { HomeIntroConfig } from "@/components/widgets/HomeIntroWidget";
import type { HomePairListConfig } from "@/components/widgets/HomePairListWidget";
import type { CoverImageConfig } from "@/components/widgets/CoverImageWidget";
import type { CodeConfig } from "@/components/widgets/CodeWidget";
import type { MemoryPostConfig } from "@/components/widgets/MemoryPostWidget";
import type { StatsConfig } from "@/components/widgets/StatsWidget";
import type { TagCloudConfig } from "@/components/widgets/TagCloudWidget";
import type { CoverCollageConfig } from "@/components/widgets/CoverCollageWidget";
import type { TextBoxConfig } from "@/components/widgets/TextBoxWidget";
import type { DividerConfig } from "@/components/widgets/DividerWidget";
import type { YouTubeEmbedConfig } from "@/components/widgets/YouTubeEmbedWidget";
import type { MusicPlayerConfig } from "@/components/widgets/MusicPlayerWidget";
import type { TimelineConfig } from "@/components/widgets/TimelineWidget";
import type { ButtonConfig } from "@/components/widgets/ButtonWidget";
import type { PhotoConfig } from "@/components/widgets/PhotoWidget";
import type { PostListConfig } from "@/components/widgets/PostListWidget";

/**
 * 위젯 목록(리팩토링 R4) — 위젯마다 이름·기본 크기·처음 설정·쓸 수 있는 페이지를 한곳에 적는다.
 * 화면 부품이 없는 순수한 자료라서 서버(처음 기본 배치 만들기)와 브라우저 어디서나 읽을 수 있다.
 * 그리는 부품은 src/components/widgets/renderers.tsx, 설정 폼은 src/components/widgets/forms.tsx에 따로 등록한다.
 *
 * 새 위젯을 더할 때: lib/layout/types.ts의 WIDGET_TYPES에 이름을 넣으면, 여기와 위 두 등록부에 항목을 채울 때까지
 * 타입 검사(typecheck)가 실패한다. "위젯 추가" 목록에 보이게 하려면 picker-groups.ts에도 넣는다.
 * 합쳐져 없어진 옛 위젯(페어 바로가기·페어 정보 등)으로 저장된 것은 읽을 때 새 위젯으로 바뀐다(legacy.ts).
 */

/** 위젯 파일도 같이 쓰는 기본값(위젯 파일은 "use client"라 서버에서 값을 읽을 수 없어서 여기 둔다). */
export const CODE_DEFAULT_SIZE = { w: 280, h: 200 };

const ALL_SCOPES: LayoutScope[] = ["home", "pair", "post"];

/** 위젯마다 자기 설정 타입으로 검사한 뒤, 목록에는 타입 파라미터를 지운 채로 담는다. */
function meta<Config>(def: WidgetMeta<Config>): WidgetMeta {
  return def as unknown as WidgetMeta;
}

export const WIDGET_CATALOG: Record<WidgetType, WidgetMeta> = {
  pairProfile: meta<PairProfileConfig>({
    type: "pairProfile",
    label: "페어 프로필",
    defaultSize: { w: 460, h: 320 },
    defaultConfig: {
      style: "card",
      mediaLayout: "background",
      hideLabel: true,
      hideFields: ["status"],
    },
    availableIn: ALL_SCOPES,
  }),
  dday: meta<DdayConfig>({
    type: "dday",
    label: "D-day",
    defaultSize: { w: 200, h: 140 },
    defaultConfig: { pairId: "" },
    availableIn: ALL_SCOPES,
  }),
  quote: meta<QuoteConfig>({
    type: "quote",
    label: "오늘의 한마디",
    defaultSize: { w: 200, h: 140 },
    defaultConfig: { text: "오늘의 한마디를 적어보세요" },
    availableIn: ALL_SCOPES,
  }),
  calendar: meta<CalendarConfig>({
    type: "calendar",
    label: "미니 캘린더",
    defaultSize: { w: 260, h: 220 },
    defaultConfig: { pairId: "" },
    availableIn: ALL_SCOPES,
  }),
  note: meta<NoteConfig>({
    type: "note",
    label: "메모 / 체크리스트",
    defaultSize: { w: 240, h: 180 },
    defaultConfig: { title: "메모", items: [] },
    availableIn: ALL_SCOPES,
  }),
  guestbook: meta<GuestbookConfig>({
    type: "guestbook",
    label: "방명록",
    defaultSize: { w: 300, h: 320 },
    defaultConfig: { limit: 5 },
    availableIn: ALL_SCOPES,
  }),
  homeIntro: meta<HomeIntroConfig>({
    type: "homeIntro",
    label: "제목",
    defaultSize: { w: 1040, h: 90 },
    defaultConfig: { title: "페어 아카이브", subtitle: "" },
    availableIn: ["home"],
  }),
  homePairList: meta<HomePairListConfig>({
    type: "homePairList",
    label: "페어 목록",
    defaultSize: { w: 1040, h: 320 },
    defaultConfig: { sortBy: "default" },
    availableIn: ["home"],
  }),
  coverImage: meta<CoverImageConfig>({
    type: "coverImage",
    label: "커버 이미지",
    defaultSize: { w: 260, h: 260 },
    defaultConfig: {},
    availableIn: ["pair", "post"],
  }),
  code: meta<CodeConfig>({
    type: "code",
    label: "코드(HTML)",
    defaultSize: CODE_DEFAULT_SIZE,
    defaultConfig: { html: "" },
    availableIn: ALL_SCOPES,
  }),
  memoryPost: meta<MemoryPostConfig>({
    type: "memoryPost",
    label: "오늘의 기록",
    defaultSize: { w: 260, h: 220 },
    defaultConfig: {},
    availableIn: ["home", "pair"],
  }),
  stats: meta<StatsConfig>({
    type: "stats",
    label: "통계",
    defaultSize: { w: 320, h: 100 },
    defaultConfig: {},
    availableIn: ["home", "pair"],
  }),
  tagCloud: meta<TagCloudConfig>({
    type: "tagCloud",
    label: "태그 모음",
    defaultSize: { w: 320, h: 140 },
    defaultConfig: {},
    availableIn: ["home", "pair"],
  }),
  coverCollage: meta<CoverCollageConfig>({
    type: "coverCollage",
    label: "커버 콜라주",
    defaultSize: { w: 320, h: 320 },
    defaultConfig: { source: "pairs" },
    availableIn: ["home", "pair"],
  }),
  textBox: meta<TextBoxConfig>({
    type: "textBox",
    label: "글상자",
    defaultSize: { w: 240, h: 100 },
    defaultConfig: { text: "텍스트를 입력하세요", background: false },
    availableIn: ALL_SCOPES,
  }),
  divider: meta<DividerConfig>({
    type: "divider",
    label: "구분선",
    defaultSize: { w: 320, h: 32 },
    defaultConfig: { style: "solid", thickness: 1 },
    availableIn: ALL_SCOPES,
  }),
  youtubeEmbed: meta<YouTubeEmbedConfig>({
    type: "youtubeEmbed",
    label: "유튜브 임베드",
    defaultSize: { w: 400, h: 225 },
    defaultConfig: { url: "" },
    availableIn: ALL_SCOPES,
  }),
  musicPlayer: meta<MusicPlayerConfig>({
    type: "musicPlayer",
    label: "뮤직 플레이어",
    defaultSize: { w: 220, h: 220 },
    defaultConfig: { url: "", skin: "lp", tracks: [] },
    availableIn: ALL_SCOPES,
  }),
  timeline: meta<TimelineConfig>({
    type: "timeline",
    label: "연표",
    defaultSize: { w: 320, h: 280 },
    defaultConfig: { orientation: "vertical", mode: "preset" },
    availableIn: ALL_SCOPES,
  }),
  button: meta<ButtonConfig>({
    type: "button",
    label: "버튼",
    defaultSize: { w: 160, h: 48 },
    defaultConfig: { text: "버튼" },
    availableIn: ALL_SCOPES,
  }),
  photo: meta<PhotoConfig>({
    type: "photo",
    label: "사진",
    defaultSize: { w: 240, h: 290 },
    defaultConfig: {
      entries: [],
      frame: "polaroid",
      aspect: "square",
      imageFit: "cover",
      layout: "row",
      tileWidthPercent: 100,
      hideBackground: true,
    },
    availableIn: ALL_SCOPES,
  }),
  postList: meta<PostListConfig>({
    type: "postList",
    label: "글 목록",
    defaultSize: { w: 720, h: 460 },
    defaultConfig: { template: "kindTabs", filter: { sortOrder: "desc" } },
    availableIn: ALL_SCOPES,
  }),
};

export const WIDGET_LIST = Object.values(WIDGET_CATALOG);
