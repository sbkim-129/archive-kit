import type { WidgetType } from "@/lib/layout/types";

/**
 * 편집 화면 "위젯 추가" 목록의 묶음과 순서. 위젯 목록(catalog.ts)은 위젯이 "무엇인지"를,
 * 여기는 "어떻게 골라 쓰게 보여줄지"만 정한다. 새 위젯을 만들면 여기 알맞은 묶음에 한 줄 넣는다.
 *
 * main: 묶음에 늘 보이는 위젯(실제로 자주 쓰는 순서). more: "잘 안 쓰는 위젯 더보기"를 눌러야 보인다.
 * 여기 없는 위젯은 맨 끝 "기타" 묶음에 들어간다(빠뜨려도 사라지지 않게).
 */
export interface PickerGroup {
  id: string;
  label: string;
  main: WidgetType[];
  more: WidgetType[];
}

export const PICKER_GROUPS: PickerGroup[] = [
  {
    id: "text",
    label: "글자·꾸미기",
    main: ["code", "textBox", "button"],
    more: ["homeIntro", "divider", "quote", "note"],
  },
  { id: "photo", label: "사진", main: ["photo"], more: ["coverImage", "coverCollage"] },
  { id: "pair", label: "페어", main: ["pairProfile", "stats"], more: ["homePairList", "dday"] },
  {
    id: "posts",
    label: "글 목록",
    main: ["postList", "timeline", "tagCloud"],
    more: ["memoryPost", "calendar"],
  },
  { id: "media", label: "음악·영상", main: ["musicPlayer"], more: ["youtubeEmbed"] },
  { id: "etc", label: "기타", main: [], more: ["guestbook"] },
];

/** 위젯 추가 버튼 아래 작게 보이는 한 줄 설명. 이름만으로 헷갈리는 위젯 위주. */
export const WIDGET_HINTS: Partial<Record<WidgetType, string>> = {
  code: "HTML로 소품 직접 만들기",
  textBox: "문구·캡션 한 줄",
  button: "링크 이동·텍스트 복사",
  homeIntro: "홈 맨 위 큰 제목",
  divider: "가로·세로 선",
  quote: "날마다 바뀌는 한마디",
  note: "메모·체크리스트",
  photo: "폴라로이드·필름·테이프 틀",
  coverImage: "이 페어·글의 커버",
  coverCollage: "커버들을 모아서",
  pairProfile: "페어 카드·정보표·두 사람 프로필",
  stats: "함께한 날·글 수",
  homePairList: "모든 페어 한 줄씩",
  dday: "기념일까지 남은 날",
  postList: "리스트·갤러리·폴라로이드 등 여러 모양",
  timeline: "기간·에피소드 연표",
  tagCloud: "태그를 알약처럼",
  memoryPost: "지난 글 하나 무작위로",
  calendar: "글 쓴 날 달력",
  musicPlayer: "유튜브 음악 재생(스킨)",
  youtubeEmbed: "유튜브 영상 그대로",
  guestbook: "방문자가 남기는 글",
};
