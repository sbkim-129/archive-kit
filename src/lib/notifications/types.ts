/** 노션 알림 DB에서 동기화해 저장해 둔 알림 하나. 매일 같은 시간에 다시 뜬다. */
export interface StoredNotification {
  id: string;
  title: string;
  /** 줄바꿈만 살린 글자. */
  body: string;
  /** 매일 뜨는 시간(한국 시간) "HH:MM". */
  time: string;
  /** 노션에서 만든 시각(ISO). 이보다 앞선 날의 알림은 없는 것으로 친다. */
  createdAt: string;
  /** 누르면 이동할 주소. http(s) 또는 사이트 안 주소(/로 시작)만 남긴다. */
  link: string | null;
  hidden: boolean;
  hiddenReason: "작성 중" | "시간 형식 확인" | "노션에서 사라짐" | null;
}

export interface NotificationsDocument {
  syncedAt: string;
  items: Record<string, StoredNotification>;
}

/** 방문자에게 내려주는 모양 — 가장 최근에 뜬 회차 하나씩. */
export interface PublicNotification {
  id: string;
  /** 회차 구분(알림 id + 한국 날짜). 읽음은 이 값으로 기억해서, 다음 날 같은 시간이 되면 다시 안 읽음이 된다. */
  key: string;
  title: string;
  body: string;
  /** 이번 회차가 뜬 시각(ISO). */
  showAt: string;
  link: string | null;
}
