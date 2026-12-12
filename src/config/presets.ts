/** 스타일 프리셋. 실제 값(색·글꼴·모서리 등)은 preset-styles.ts에 있다. (DEV-SPEC 6장) */
export const STYLE_PRESETS = [
  { id: "minimal", label: "미니멀", description: "기본값 · 여백과 선만" },
  { id: "kraft", label: "크라프트 다이어리", description: "종이 · 테이프" },
  { id: "glassmorphism", label: "글래스모피즘", description: "반투명 · 블러" },
  { id: "brutalism", label: "브루탈리즘", description: "굵은 선 · 하드 그림자" },
  { id: "pixel", label: "픽셀아트", description: "MONA12 · 12px 배수" },
  { id: "ios", label: "iOS", description: "홈 위젯풍 · 큰 둥근 카드" },
  { id: "macos", label: "Mac OS", description: "반투명 창 · 은은한 배경화면" },
  { id: "editorial", label: "에디토리얼", description: "잡지 · 명조 · 가는 선" },
] as const;

export type PresetId = (typeof STYLE_PRESETS)[number]["id"];

export const DEFAULT_PRESET: PresetId = "minimal";
