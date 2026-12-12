import type { ThemeOverrides } from "@/lib/layout/types";
import type { PresetId } from "./presets";

/** 미니멀(꾸미기 전 기본 상태) — DEV-SPEC 6장 확정값. 글꼴 기본값은 SUIT(꾸미기에서 다른 글꼴로 바꿀 수 있다). */
const MINIMAL: ThemeOverrides = {
  preset: "minimal",
  colors: { background: "#FFFFFF", paper: "#FFFFFF", line: "#EAE7E1", ink: "#1A1A18", accent: "#6B5BA6" },
  fonts: { heading: "suit", body: "suit", hand: "suit" },
  texture: null,
  radius: 2,
  shadow: null,
  tilt: 0,
};

/** 크라프트 다이어리 — 와이어프레임(Home.dc.html) 팔레트 기준. */
const KRAFT: ThemeOverrides = {
  preset: "kraft",
  colors: { background: "#EFE9DC", paper: "#FFFDF7", line: "#DDD5C2", ink: "#1E1B16", accent: "#B4543A" },
  fonts: { heading: "gowun-batang", body: "gowun-dodum", hand: "isyun" },
  texture: "dots",
  radius: 3,
  shadow: "3px 4px 0 rgba(30,27,22,0.07)",
  tilt: 0,
};

/**
 * 글래스모피즘 — iOS "리퀴드 글래스" 느낌. 밝고 화사한(오로라) 바탕 위에 뜬 반투명 유리 카드.
 * 위쪽에 빛이 닿는 얇은 하이라이트 + 진한 블러·채도로 유리 질감을 낸다.
 */
const GLASSMORPHISM: ThemeOverrides = {
  preset: "glassmorphism",
  colors: {
    background: "#EEF1FA",
    paper: "rgba(255,255,255,0.55)",
    line: "rgba(255,255,255,0.8)",
    ink: "#15182B",
    accent: "#0A84FF",
  },
  fonts: { heading: "suit", body: "suit", hand: "suit" },
  texture: "aurora",
  radius: 24,
  shadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 12px 34px rgba(31,38,135,0.16)",
  blur: "blur(24px) saturate(180%)",
  tilt: 0,
};

/**
 * 브루탈리즘 — 와이어프레임(ThemeEditor.dc.html) 미리보기 개념(굵은 선·하드 그림자) 기준.
 * 채도 높은 바탕 위에 흰 카드 + 굵은 검정 테두리 + 그림자가 그대로 찍히는 하드 섀도우.
 * 모서리는 0(직각), 기울임 없음, 부드러운 블러 없음 — 전부 "날것 그대로" 쪽으로.
 */
const BRUTALISM: ThemeOverrides = {
  preset: "brutalism",
  colors: { background: "#F2E14C", paper: "#FFFFFF", line: "#000000", ink: "#000000", accent: "#0040FF" },
  fonts: { heading: "suit", body: "suit", hand: "suit" },
  texture: "grid",
  radius: 0,
  shadow: "4px 4px 0 #000000",
  blur: null,
  borderWidth: 3,
  tilt: 0,
};

/**
 * 픽셀아트 — 와이어프레임(ThemeEditor.dc.html) 미리보기 개념(어두운 남색 + 시안 테두리) 기준.
 * 8비트 게임 화면 느낌: 어두운 남색 바탕에 파란 카드, 밝은 시안 테두리, 계단식(블러 없는) 그림자.
 * 글꼴은 픽셀 폰트 MONA12 — 12px 배수 크기에서만 또렷하다(DEV-SPEC 6장).
 */
const PIXEL: ThemeOverrides = {
  preset: "pixel",
  colors: { background: "#1B2A3C", paper: "#2E4B6B", line: "#7FD4E8", ink: "#EAF6FF", accent: "#5B7FFF" },
  fonts: { heading: "mona12", body: "mona12", hand: "mona12" },
  texture: "grid",
  radius: 0,
  shadow: "3px 3px 0 #0B121B",
  blur: null,
  borderWidth: 3,
  tilt: 0,
};

/**
 * iOS — iOS 시스템 UI를 그대로 베끼는 게 아니라, 요즘 유행하는 "iOS 홈 화면 위젯풍(베ント 그리드)".
 * 카드가 홈 화면 위젯처럼 큼직하고 둥근(스퀘어클) 라벤더 톤 타일로 떠 있고, 그림자는 도톰하고 부드럽게
 * 퍼져서 진짜 떠 있는 느낌을 준다. 포인트 색은 애플 시스템 인디고 — 흰 글자와도 잘 어울린다.
 * 테두리는 없음(굵기 0) — 색과 그림자만으로 카드를 구분한다.
 */
const IOS: ThemeOverrides = {
  preset: "ios",
  colors: { background: "#F2F2F7", paper: "#EEF0FF", line: "#DEE2FA", ink: "#1C1C1E", accent: "#5E5CE6" },
  fonts: { heading: "suit", body: "suit", hand: "suit" },
  texture: null,
  radius: 28,
  shadow: "0 10px 28px rgba(28,28,30,0.10)",
  blur: null,
  borderWidth: 0,
  tilt: 0,
};

/**
 * Mac OS — 요즘 macOS 데스크톱 느낌. 은은한 그라데이션 배경화면(오로라) 위에 반투명하게 비치는
 * 흰 창(카드), 가는 회색 테두리, 넓게 퍼지는 부드러운 그림자, 시스템 파란색 포인트.
 */
const MACOS: ThemeOverrides = {
  preset: "macos",
  colors: {
    background: "#E9ECF2",
    paper: "rgba(255,255,255,0.78)",
    line: "rgba(0,0,0,0.10)",
    ink: "#1D1D1F",
    accent: "#007AFF",
  },
  fonts: { heading: "suit", body: "suit", hand: "suit" },
  texture: "aurora",
  auroraColors: { a: "#ffffff", b: "#8fb4ff", c: "#d7b8ff", d: "#ffd9b8" },
  radius: 12,
  shadow: "0 1px 1px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.12)",
  blur: "blur(28px) saturate(170%)",
  borderWidth: 1,
  tilt: 0,
};

/**
 * 에디토리얼 — 잡지·신문 지면 느낌. 미색 종이 위에 검정 명조 제목, 가는 검정 괘선,
 * 그림자·모서리 없이 선과 여백으로만 구분한다. 포인트는 잡지 표지풍 진한 빨강.
 */
const EDITORIAL: ThemeOverrides = {
  preset: "editorial",
  colors: { background: "#F6F2EA", paper: "#FBF8F2", line: "#1A1814", ink: "#15130F", accent: "#B3261E" },
  fonts: { heading: "hs-gliding-serif", body: "ridibatang", hand: "sunggok-serif" },
  texture: null,
  radius: 0,
  shadow: null,
  blur: null,
  borderWidth: 1,
  tilt: 0,
};

/** 프리셋별 실제 값. (DEV-SPEC 6장) */
export const PRESET_STYLE_DEFAULTS: Record<PresetId, ThemeOverrides> = {
  minimal: MINIMAL,
  kraft: KRAFT,
  glassmorphism: GLASSMORPHISM,
  brutalism: BRUTALISM,
  pixel: PIXEL,
  ios: IOS,
  macos: MACOS,
  editorial: EDITORIAL,
};
