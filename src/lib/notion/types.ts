import type { Visibility } from "@/config/notion";

export interface SyncedPair {
  id: string;
  name: string;
  userCharacter: string;
  partnerCharacter: string;
  relationship: string;
  startDate: string | null;
  /** 캐릭터 생일(월·일만 쓴다). 칸이 생기기 전에 동기화된 기록에는 없다. */
  userBirthday?: string | null;
  partnerBirthday?: string | null;
  keywords: string[];
  status: string | null;
  postIds: string[];
  /** 노션 페이지 커버를 복사한 사진 저장소 경로. 별도 속성 없이 노션 페이지 커버를 쓴다. */
  coverPath: string | null;
  /** coverPath를 어느 노션 커버에서 복사했는지(주소에서 매번 바뀌는 서명을 뺀 부분). 같으면 다음 동기화 때 다시 올리지 않는다. */
  coverSourceKey?: string | null;
  /** 사이트에서 정한 주소 이름(/pairs/<이름>). 동기화가 쓰는 값이 아니라 읽을 때 꾸미기 저장소에서 붙인다(src/lib/site-index.ts). */
  slug?: string;
}

export type HiddenReason = "작성 완료 해제" | "노션에서 사라짐" | null;

export interface SyncedPostSummary {
  id: string;
  title: string;
  pairId: string | null;
  kind: string | null;
  tags: string[];
  date: string | null;
  summary: string;
  order: number | null;
  visibility: Visibility;
  coverPath: string | null;
  /** SyncedPair.coverSourceKey와 같다. */
  coverSourceKey?: string | null;
  lastEditedTime: string;
  hidden: boolean;
  hiddenReason: HiddenReason;
}

/** 블록마다 저장하는 형태. content는 블록 타입별 노션 원본 구조(이미지 등 일부만 가공). */
export interface StoredBlock {
  id: string;
  type: string;
  removed: boolean;
  content: unknown;
  children: StoredBlock[];
}

export interface PostDocument {
  id: string;
  lastEditedTime: string;
  blocks: StoredBlock[];
}

export interface SyncStats {
  added: number;
  updated: number;
  hidden: number;
  imagesCopied: number;
  /** "보내기" 상태인 알림 수. 알림 동기화가 생기기 전 기록에는 없다. */
  notifications?: number;
  /** 알림 DB를 못 읽었을 때만 있다(글 동기화는 그래도 끝난다). */
  notificationsError?: string;
  /** 바깥 호출 한도 때문에 이번에 다 못 한 글 수. 0보다 크면 동기화를 한 번 더 돌린다. */
  remaining?: number;
  /**
   * 다 못 한 글 가운데 이번에 조금이라도 나아간 글 수(블록을 몇 쪽 더 읽었거나 사진을 몇 장 더 옮김).
   * remaining이 그대로여도 이 값이 0보다 크면 멈춘 게 아니다(관리자 화면이 계속 이어서 돌린다).
   */
  progressed?: number;
  /** 오류 때문에 이번에 못 가져온 글. 예전 내용은 그대로 두고 다음 동기화에서 다시 해 본다. */
  failedPosts?: { id: string; title: string; error: string }[];
  /** 글은 가져왔지만 일부(원본이 안 열리는 사진·커버 등)를 못 가져온 것. 사람이 읽는 문장. */
  warnings?: string[];
  /** 매일 백업을 못 만들었을 때만 있다(글 동기화는 그래도 끝난다). */
  backupError?: string;
}

export interface IndexDocument {
  syncedAt: string;
  pairs: Record<string, SyncedPair>;
  posts: Record<string, SyncedPostSummary>;
  lastRun: SyncStats;
  lastBackupDate: string | null;
}
