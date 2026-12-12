/**
 * 노션 DB/속성 이름 매핑.
 * 노션에서 속성 이름을 바꾸면 코드를 고치지 않고 여기만 고치면 된다. (DEV-SPEC 2장)
 */

/**
 * 노션 DB(데이터 소스) 주소. 사람마다 다르니 환경변수로 받는다(설치 안내: SETUP-FOR-AI.md).
 * 노션에서 DB를 열고 "⋯ → 데이터 소스 관리 → 데이터 소스 ID 복사"로 얻는다.
 */
function dataSourceId(name: string): string {
  const id = process.env[name]?.trim();
  if (!id) throw new Error(`노션 DB 주소 환경변수 ${name}가 비어 있어요. 설치 안내(SETUP-FOR-AI.md)를 확인해 주세요.`);
  return id;
}

export const pairDataSourceId = () => dataSourceId("NOTION_PAIR_DB_ID");
export const postDataSourceId = () => dataSourceId("NOTION_POST_DB_ID");

/** 페어 DB 속성 이름 */
export const PAIR_PROPS = {
  name: "이름",
  userCharacter: "유저 캐릭터",
  partnerCharacter: "상대 캐릭터",
  relationship: "관계",
  startDate: "시작일",
  userBirthday: "유저 생일",
  partnerBirthday: "상대 생일",
  keywords: "키워드",
  status: "상태",
  posts: "글",
} as const;

/** 글 DB 속성 이름 */
export const POST_PROPS = {
  title: "제목",
  status: "상태",
  pair: "페어",
  kind: "종류",
  tags: "태그",
  date: "날짜",
  summary: "요약",
  order: "순서",
  visibility: "공개 범위",
} as const;

/** 글 DB `상태` 값 — 이 값일 때만 동기화한다 */
export const POST_STATUS_PUBLISHED = "작성 완료";

/** 글 DB `공개 범위` 값 */
export const VISIBILITY = {
  private: "비공개",
  public: "공개",
  password: "비밀번호",
} as const;
export type Visibility = (typeof VISIBILITY)[keyof typeof VISIBILITY];

/** 알림 DB (사이트 메뉴바 🔔). */
export const notificationDataSourceId = () => dataSourceId("NOTION_NOTIFICATION_DB_ID");

/** 알림 DB 속성 이름 */
export const NOTIFICATION_PROPS = {
  title: "제목",
  body: "내용",
  /** 매일 뜨는 시간. 노션에 시간만 담는 칸이 없어서 글자 칸("21:00")으로 둔다. */
  time: "노출 시간",
  status: "상태",
  link: "링크",
} as const;

/** 알림 DB `상태` 값 — 이 값일 때만 사이트에 띄운다 */
export const NOTIFICATION_STATUS_SEND = "보내기";
