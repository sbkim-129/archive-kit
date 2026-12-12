import type { PresetId } from "@/config/presets";

/** 홈 / 페어 / 글 세 범위가 같은 편집기 엔진을 쓴다. (DEV-SPEC 5장) */
export type LayoutScope = "home" | "pair" | "post";

export interface ThemeColors {
  background?: string;
  paper?: string;
  /** 선·테두리 색. 프리셋마다 배경과 어울리게 다르다(예: 미니멀은 회색 계열, 크라프트는 따뜻한 갈색 계열). */
  line?: string;
  ink?: string;
  accent?: string;
  bubbleCharacter?: string;
  bubbleUser?: string;
  /** 위젯 카드 배경. 비우면 종이색. */
  card?: string;
  /** 채운 버튼 색. 비우면 포인트 색을 살짝 진하게. */
  button?: string;
  /** 채운 버튼 위 글자색. 비우면 흰색. */
  buttonInk?: string;
}

export interface ThemeFonts {
  heading?: string;
  body?: string;
  hand?: string;
}

/** 바탕 질감이 "오로라"일 때 색 얼룩 4개 각각의 색. 안 고른 자리는 기본 팔레트를 쓴다. */
export interface AuroraColors {
  a?: string;
  b?: string;
  c?: string;
  d?: string;
}

/**
 * 링크를 다른 곳(카카오톡·디스코드 등)에 공유했을 때 뜨는 미리보기(오픈 그래프)를 직접
 * 정할 수 있게 한다. 안 건드린 항목은 실제 제목·요약·커버 이미지를 그대로 쓴다.
 */
export interface OgOverride {
  title?: string;
  description?: string;
  /** 공유용으로 따로 올린 이미지의 저장 경로. */
  imagePath?: string;
}

export type ParticleKind = "snow" | "sparkle" | "star" | "crossDot";
/** 파티클이 흘러가는 방향. */
export type ParticleDirection = "down" | "up" | "left" | "right";

export interface ParticleSetting {
  enabled: boolean;
  kind: ParticleKind;
  /** 비우면 "아래로". */
  direction?: ParticleDirection;
  /** 1~100, 비우면 50. 얼마나 많이 나오는지. */
  amount?: number;
  /** 비우면 흰색(#ffffff). */
  color?: string;
  /** 0~1, 비우면 1(완전 불투명). */
  opacity?: number;
}

/** 홈·페어·글마다 따로 켜고 끌 수 있는 파티클 꾸미기 효과. */
export interface ParticleTheme {
  /** 마우스를 따라다니는 효과. */
  mouse?: ParticleSetting;
  /** 화면 전체에 은은하게 계속 떠다니는 효과. */
  background?: ParticleSetting;
}

/** 배경 움직임: 끄기 / 천천히 / 보통. */
export type BackgroundMotion = "off" | "slow" | "normal";

/**
 * 페이지 배경(바탕색·질감 위를 덮는 층). 화면 뒤에 고정돼 있고 글·위젯은 그 위로 스크롤된다.
 * kind가 "none"이면 위 단계에서 물려받은 배경도 끈다.
 */
export interface BackgroundSetting {
  kind: "none" | "image" | "gradient";
  /** 이미지: 사진 저장소 경로. */
  imagePath?: string;
  /** 이미지: 흐림 정도(px, 0~30). */
  blur?: number;
  /** 이미지: -80(밝게) ~ 80(어둡게). 0이면 그대로. */
  tone?: number;
  /** 이미지: 꽉 채우기 / 전체 보이기 / 바둑판(작은 무늬 반복). */
  fit?: "cover" | "contain" | "tile";
  /** 그라디언트: 2~3색. */
  colors?: string[];
  /** 그라디언트: 방향(도). */
  angle?: number;
  /** 이미지는 아주 천천히 확대·이동, 그라디언트는 색이 흐른다. 기기에서 "동작 줄이기"를 켜면 멈춘다. */
  motion?: BackgroundMotion;
}

/** 마우스 커서 모양. image는 직접 올린 이미지(32px 정도 권장). */
export type DecorCursor = "default" | "arrow" | "heart" | "star" | "sparkle" | "dot" | "image";
/** 화면 가장자리에 두르는 틀. */
export type DecorFrame = "none" | "border" | "double" | "stitch" | "rings" | "tape";
/** 화면 전체를 살짝 덮는 질감. image는 직접 올린 이미지. */
export type DecorOverlay = "none" | "paper" | "grain" | "vignette" | "scanline" | "image";
/** 메뉴바 모양. glass는 지금 기본(유리 느낌, 위에 붙음). */
export type DecorNav = "glass" | "pill" | "solid" | "clear";
/** 페이지가 열릴 때 본문이 나타나는 방식. */
export type DecorEnter = "none" | "fade" | "rise" | "zoom" | "blur";
/** 사이트에 처음 들어올 때(방문당 한 번) 덮었다 걷히는 인트로. */
export type DecorIntro = "none" | "fade" | "curtain" | "shutter";
/** 브라우저 스크롤 막대 색. */
export type DecorScrollbar = "default" | "accent" | "thin";

/**
 * 페이지 전체 장식(커서·틀·덮개·메뉴바 모양·등장 효과·인트로·스크롤 막대). 테마의 한 항목이라 테마와 함께 저장되고,
 * 글은 페어 것을 항목별로 물려받는다. 읽는 면에만 붙는다(편집 화면 제외).
 */
export interface PageDecor {
  cursor?: DecorCursor;
  cursorImagePath?: string;
  frame?: DecorFrame;
  overlay?: DecorOverlay;
  overlayImagePath?: string;
  /** 덮개 진하기 0~100, 비우면 50. */
  overlayStrength?: number;
  nav?: DecorNav;
  enter?: DecorEnter;
  intro?: DecorIntro;
  /** 인트로에 보일 글. 비우면 사이트 이름. */
  introText?: string;
  scrollbar?: DecorScrollbar;
}

/**
 * 안 건드린 항목은 undefined로 둔다. 홈·페어는 고른 프리셋(없으면 미니멀)의 기본값을 따르고,
 * 글은 프리셋을 따로 고르지 않으면 자기 페어의 테마를 따른다(lib/layout/merge-theme.ts, DEV-SPEC 5장).
 */
export interface ThemeOverrides {
  preset?: PresetId;
  colors?: ThemeColors;
  fonts?: ThemeFonts;
  texture?: string | null;
  /** 바탕 질감이 "aurora"일 때만 쓴다. */
  auroraColors?: AuroraColors;
  radius?: number;
  shadow?: string | null;
  /** 카드 뒤 배경을 흐리게 하는 CSS backdrop-filter 값 (글래스모피즘용). 없으면 안 흐림. */
  blur?: string | null;
  /** 카드·위젯 테두리 굵기(px). 브루탈리즘처럼 굵은 선을 쓰는 프리셋용. */
  borderWidth?: number;
  tilt?: number;
  narrationStyle?: string;
  /** 글 상세에서만 쓴다. 비우면 "표준"(720px). "넓게"는 홈·페어와 같은 1040px. */
  contentWidth?: "standard" | "wide";
  /** 링크 공유 시 미리보기(오픈 그래프) 직접 수정. */
  og?: OgOverride;
  /** 이 페이지에서만 보이는 파티클 꾸미기 효과. */
  particles?: ParticleTheme;
  /** 페이지 배경(이미지·그라디언트). 글은 페어의 배경을 물려받는다. */
  background?: BackgroundSetting;
  /**
   * 커스텀 CSS(스킨 코드). 테마 칸으로 못 하는 꾸미기를 직접 쓴 CSS로. 읽는 면에만 붙고 편집 화면에는 안 붙는다.
   * 글은 페어 테마의 CSS 뒤에 글 것이 덧붙는다(글에서 프리셋을 직접 고르면 페어 것은 안 따라온다).
   */
  customCss?: string;
  /** 페이지 전체 장식. */
  decor?: PageDecor;
}

export const CONTENT_WIDTH_PX: Record<NonNullable<ThemeOverrides["contentWidth"]>, number> = {
  standard: 720,
  wide: 1040,
};

export interface StickerAnchorBlock {
  mode: "block";
  blockId: string;
  /** 컬럼 너비 대비 0~1 */
  dx: number;
  /** px, 블록 위쪽 기준 */
  dy: number;
}

export interface StickerAnchorPage {
  mode: "page";
  xPercent: number;
  yPx: number;
}

export type StickerAnchor = StickerAnchorBlock | StickerAnchorPage;

export interface LayoutItemMobile {
  hide?: boolean;
  order?: number;
  span?: 1 | 2;
}

/** 스티커와 위젯은 같은 아이템 구조를 쓴다 (DEV-SPEC 5장). */
export interface StickerItem {
  id: string;
  kind: "sticker";
  assetId: string;
  anchor: StickerAnchor;
  size: { w: number; h: number };
  rotation: number;
  z: number;
  mobile?: LayoutItemMobile;
  /**
   * 칸 층에 들어 있으면 그 칸 이름(docs/features/page-types.md), 비어 있으면 자유 층.
   * 칸에 넣어도 anchor(자유 층 위치)는 그대로 둬서, 칸을 끄면 원래 자리로 돌아간다.
   */
  slot?: string;
  /** 같은 칸 줄(예: 2단 고정 영역) 안에서의 순서. 작을수록 위. */
  slotOrder?: number;
  /** 칸 안에서 크기 맞춤. 비우면 꽉 채우기. */
  slotFit?: SlotFit;
}

/** 칸 정렬 위치. */
export type SlotAlign = "start" | "center" | "end";

/**
 * 칸 안에서 위젯 크기 맞춤(docs/features/page-types.md). fill: 칸을 꽉 채운다(기본).
 * natural: 위젯 크기(size) 그대로 두고 칸 안에서 x(가로)·y(세로)로 정렬한다. 칸보다 크면 칸에 맞춰 줄어든다.
 * 별자리 그룹은 원래 위젯 크기대로 놓여서 쓰지 않는다.
 */
export interface SlotFit {
  mode: "fill" | "natural";
  x?: SlotAlign;
  y?: SlotAlign;
}

/**
 * 위젯 타입 이름 목록. 새 위젯은 여기 이름을 더하고 위젯 목록(src/lib/widgets/catalog.ts)과
 * 그리기·설정 폼 등록부(src/components/widgets/renderers.tsx, forms.tsx)에 등록한다.
 * 저장 검사기(lib/layout/document.ts)가 이 목록에 없는 타입은 거절한다.
 * homeIntro/homePairList는 홈의 "기본 콘텐츠"를 감싸는 위젯이다 — 이것도 다른 위젯처럼 옮기고 크기 바꾸고 지울 수 있다.
 * 처음 꾸밀 때는 defaultCoreItems()가 기본 배치를 미리 놓아준다. 합쳐져 없어진 옛 위젯 이름(pairLink·pairInfo 등)은
 * 여기 없다 — 그렇게 저장된 것은 읽을 때 새 위젯으로 바뀐다(src/lib/widgets/legacy.ts).
 */
export const WIDGET_TYPES = [
  "pairProfile",
  "dday",
  "quote",
  "calendar",
  "note",
  "guestbook",
  "homeIntro",
  "homePairList",
  "coverImage",
  "code",
  "memoryPost",
  "stats",
  "tagCloud",
  "coverCollage",
  "textBox",
  "divider",
  "youtubeEmbed",
  "musicPlayer",
  "timeline",
  "button",
  "photo",
  "postList",
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number];

export interface WidgetItem {
  id: string;
  kind: "widget";
  widgetType: WidgetType;
  anchor: StickerAnchor;
  size: { w: number; h: number };
  rotation: number;
  z: number;
  mobile?: LayoutItemMobile;
  /** StickerItem.slot 참고. */
  slot?: string;
  slotOrder?: number;
  slotFit?: SlotFit;
  /** 위젯별 설정값. 실제 모양은 레지스트리의 타입별 정의를 따른다. */
  config: Record<string, unknown>;
}

export type LayoutItem = StickerItem | WidgetItem;

/** 이미지 그룹 표시 방식. (DEV-SPEC 4장) */
export type ImageGroupDisplay = "stack" | "gallery" | "slide";

/** HTML 블록 높이는 저장값을 쓴다. 자동 추정값 위에 관리자가 슬라이더로 조정. (DEV-SPEC 4장) */
export interface HtmlBlockSetting {
  heightDesktop?: number;
  heightMobile?: number;
}

/** 인용 블록 표시 방식. narration: 가운데 정렬된 옅은 나레이션 문구로. (DEV-SPEC 4장) */
export type QuoteDisplay = "default" | "narration";
/** 콜아웃 블록 표시 방식. bubble: 말풍선 모양(한쪽 모서리만 각진)으로. (DEV-SPEC 4장) */
export type CalloutDisplay = "default" | "bubble";
/** 말풍선이 누구 것인지. character(상대 캐릭터)는 왼쪽, user(유저 캐릭터)는 오른쪽에 붙는다. */
export type CalloutSpeaker = "character" | "user";

export interface BlockSetting {
  imageGroupDisplay?: ImageGroupDisplay;
  html?: HtmlBlockSetting;
  quoteDisplay?: QuoteDisplay;
  calloutDisplay?: CalloutDisplay;
  /** 말풍선일 때 누구 것인지. 비우면 상대 캐릭터(왼쪽). */
  calloutSpeaker?: CalloutSpeaker;
  /** 말풍선 위에 작게 보일 이름. 비우면 이름 없이 말풍선만. */
  calloutName?: string;
}

/** 홈·페어 페이지 탭 하나. 탭마다 스티커·위젯을 따로 배치한다. */
export interface PageTab {
  id: string;
  label: string;
  items: LayoutItem[];
}

/** 탭 모양. auto는 테마를 보고 고른다(모서리가 둥글면 알약, 굵은 테두리면 상자, 아니면 밑줄). */
export type PageTabStyle = "auto" | "underline" | "pill" | "box";

/**
 * 홈·페어 페이지 탭 설정. 첫 탭(기본 탭)의 내용은 예전처럼 LayoutDocument.items에 그대로 두고,
 * 두 번째 탭부터 tabs에 담는다 — 탭을 안 쓰는 페이지·예전 데이터는 아무것도 안 바뀐다.
 */
export interface PageTabs {
  /** 첫 탭 이름. */
  mainLabel: string;
  /** 두 번째 탭부터. 비어 있으면 탭 줄을 안 보여준다. */
  tabs: PageTab[];
  style?: PageTabStyle;
  align?: "left" | "center";
}

/** 2단 고정 영역: 왼쪽(또는 오른쪽)에 붙어 스크롤해도 따라오는 칸 줄. 모든 탭에 같이 보인다. */
export interface SidebarSetting {
  enabled: boolean;
  side: "left" | "right";
  /** 폭(px). */
  width: number;
}

/** 페이지 타입(docs/features/page-types.md). 단계별로 늘어난다. */
export const PAGE_TYPES = ["scroll", "editorial", "diary", "desktop", "canvas"] as const;
export type PageType = (typeof PAGE_TYPES)[number];

/** 에디토리얼 지면 템플릿. 칸 배치는 src/lib/layout/editorial.ts. */
export type EditorialTemplateId = "cover" | "newspaper" | "photo";

/** 에디토리얼(잡지·신문 지면) 설정. 칸 하나에 위젯 하나, 지면 바깥·위에는 자유 배치. */
/**
 * 직접 짠 칸 모양(src/lib/layout/grid-shape.ts). cols: 열 너비 비율(fr). rows: 줄 크기(에디토리얼은 최소 높이 px·0이면 내용만큼,
 * 다이어리 면은 비율 fr). areas[줄][열] = 칸 이름(같은 이름은 합친 칸, 직사각형). labels: 칸 이름표(비우면 "칸 N").
 */
export interface GridShape {
  cols: number[];
  rows: number[];
  areas: string[][];
  labels?: Record<string, string>;
}

/** "내 템플릿"(직접 짠 칸 모양을 이름 붙여 저장한 것). 다이어리 면 모양의 칸 이름은 F1, F2…로 저장해 어느 면에나 쓴다. */
export type MyTemplateKind = "editorial" | "diaryFace" | "desktop";
export interface MyLayoutTemplate {
  id: string;
  name: string;
  kind: MyTemplateKind;
  /** 에디토리얼·다이어리 면. */
  shape?: GridShape;
  /** 바탕화면. */
  cells?: DesktopCellDef[];
}

export interface EditorialSetting {
  template: EditorialTemplateId;
  /** 직접 짠 지면 칸 모양. 있으면 template 대신 쓴다(칸 이름은 ed1, ed2…). */
  custom?: GridShape;
  /** 자유 배치 판 폭 대비 지면 폭(%). 좁히면 양옆 여백에 스티커를 둘 수 있다. 비우면 100. */
  width?: number;
  /** 지면에 종이(카드) 배경을 깐다. */
  paper?: boolean;
  /** 칸 사이 구분선. */
  rules?: boolean;
}

/** 펼친 다이어리 한 면의 칸 배치. free는 칸 없이 자유 배치만. 칸 정의는 src/lib/layout/diary.ts. */
export type DiaryFaceLayout = "free" | "full" | "two" | "photo";
/** 장을 넘길 때 효과. */
export type DiaryFlip = "turn" | "slide" | "fade" | "none";
/** 가운데 접힌 곳 장식. */
export type DiaryBinding = "none" | "rings" | "stitch";

/**
 * 펼친 다이어리(양면 책) 설정. 장(펼친 양면 한 쌍) 하나가 페이지 탭 하나다 — 첫 탭이 첫 장.
 * 장마다 왼쪽·오른쪽 면의 칸 배치를 따로 고르고, 책 위 어디든 자유 배치를 올린다.
 */
/** 한 장의 면 배치. leftGrid·rightGrid(직접 짠 칸 모양, 줄은 비율)가 있으면 left·right 대신 쓴다. */
export interface DiaryFaces {
  left?: DiaryFaceLayout;
  right?: DiaryFaceLayout;
  leftGrid?: GridShape;
  rightGrid?: GridShape;
}

export interface DiarySetting {
  /** 책(펼친 양면) 높이(px, 폭 1040 기준). */
  height?: number;
  flip?: DiaryFlip;
  binding?: DiaryBinding;
  /** 책 위쪽에 장 이름 책갈피 탭을 보인다. */
  indexTabs?: boolean;
  /** 장(탭 id)별 면 배치. 없으면 양쪽 다 자유 배치. */
  faces?: Record<string, DiaryFaces>;
}

/** 한 화면 바탕화면 비율. */
export type DesktopAspect = "16:9" | "16:10" | "4:3";
/** 바탕화면 테두리: 없음 / 창(위에 제목 줄) / 모니터(두꺼운 테두리). */
export type DesktopFrame = "none" | "window" | "monitor";
/** 아이콘 칸: 없음 / 왼쪽 세로 줄 / 아래 독 / 직접 그리기(cells). 칸 정의는 src/lib/layout/desktop.ts. */
export type DesktopDock = "none" | "left" | "bottom" | "custom";

/** 바탕화면에 직접 그린 칸 하나(판 좌표, px — 폭 1040 기준). */
export interface DesktopCellDef {
  id: string;
  label?: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * 한 화면 바탕화면 설정. 스크롤 없이 화면에 딱 맞는 판(폭 1040 기준)을 화면 크기에 맞춰 통째로 키우고 줄인다.
 * 탭마다 판이 하나씩(여러 바탕화면).
 */
export interface DesktopSetting {
  aspect?: DesktopAspect;
  frame?: DesktopFrame;
  dock?: DesktopDock;
  /** 직접 그린 칸(dock = "custom"일 때). 칸 이름은 D1, D2…. */
  cells?: DesktopCellDef[];
  /** 창 테두리일 때 제목 줄 글. 비우면 사이트 이름. */
  title?: string;
}

/** 별자리 캔버스 크기(작게·보통·크게). 실제 px은 src/lib/layout/constellation.ts. */
export type ConstellationSize = "s" | "m" | "l";

/**
 * 별자리 캔버스의 그룹 — 위젯을 모아 두면 정해진 간격으로 자동 정렬된다. 그룹마다 별 하나가 찍히고,
 * 그룹 순서대로 별자리 선이 이어진다. 그룹에 든 위젯은 slot = "g:<그룹 id>", 순서는 slotOrder.
 */
export interface ConstellationGroup {
  id: string;
  /** 어느 탭의 그룹인지. 비우면 첫 탭. */
  tab?: string;
  label: string;
  /** 그룹 왼쪽 위 자리(캔버스 좌표, px). */
  x: number;
  y: number;
  /** 한 줄에 몇 개씩 놓을지. */
  columns: number;
  /** 위젯 사이 간격(px). */
  gap: number;
  /** 위젯 폭 맞추기: 있으면 그룹 안 위젯을 모두 이 폭(px)으로 놓는다(높이는 각자). 비우면 각자 크기 그대로. */
  itemWidth?: number;
}

/** 별자리 캔버스 설정. 사방으로 끌어서 둘러보는 넓은 판. */
export interface ConstellationSetting {
  size?: ConstellationSize;
  /** 짙은 우주 배경(끄면 테마 바탕 그대로). */
  space?: boolean;
  /** 반짝이는 별 무늬. */
  stars?: boolean;
  /** 그룹 사이 별자리 선. */
  lines?: boolean;
  groups?: ConstellationGroup[];
}

/** 페이지 타입·칸 설정(docs/features/page-types.md). 없으면 지금처럼 세로 스크롤 한 장. */
export interface PageLayout {
  /** 비우면 세로 스크롤. */
  type?: PageType;
  editorial?: EditorialSetting;
  diary?: DiarySetting;
  desktop?: DesktopSetting;
  canvas?: ConstellationSetting;
  sidebar?: SidebarSetting;
}

export interface LayoutDocument {
  /**
   * 저장 모양의 버전(lib/layout/document.ts의 LAYOUT_VERSION). 저장할 때 서버가 붙인다. 없으면 버전 표시 전(2026-11 이전)에 저장된 것.
   * 모양을 바꾸면 버전을 올리고, 읽을 때 옛 버전을 새 모양으로 바꾼다(normalizeLayoutDocument).
   */
  version?: number;
  theme: ThemeOverrides;
  /** 첫 탭(탭을 안 쓰면 페이지 전체)의 스티커·위젯. */
  items: LayoutItem[];
  /** 블록 ID(첫 블록 기준) -> 그 블록(또는 이미지 그룹)의 설정 */
  blockSettings: Record<string, BlockSetting>;
  /** 홈·페어에서만 쓴다. 없으면 탭 없이 한 페이지. */
  pageTabs?: PageTabs;
  /** 홈·페어에서만 쓴다. 페이지 타입·칸 설정. */
  pageLayout?: PageLayout;
}

export function emptyLayoutDocument(): LayoutDocument {
  return { theme: {}, items: [], blockSettings: {} };
}
