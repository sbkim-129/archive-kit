import type { SyncedPostSummary } from "@/lib/notion/types";
import type { Visibility } from "@/config/notion";

/**
 * 글 목록·연표·사진 같은 위젯이 "어떤 글을 보여줄지" 고르는 조건. 위젯 설정(config.filter) 안에 저장한다.
 * (이름에 "프리셋"이 남아 있는 건 예전에 조건을 따로 저장해 두고 골라 쓰던 "뷰 프리셋" 기능의 흔적이다 — 그 기능은 2026-11에 없앴다.)
 * 지금은 postIds(체크박스로 고른 글)만 쓴다. 페어·종류·태그·날짜 등 나머지 조건은 예전에 저장된 설정을
 * 그대로 보여주기 위해 남겨둔 것 — 편집 화면에서 한 번 고치면 postIds로 바뀐다.
 */
export interface ViewPresetFilter {
  /** 체크박스로 고른 글 id. 있으면(빈 배열 포함) 이 글들만 보여주고 아래 옛 조건은 안 본다. */
  postIds?: string[];
  /** @deprecated pairIds로 대체됨. 예전에 저장된 프리셋과의 호환을 위해 남겨둔다. */
  pairId?: string;
  /** 비우면 전체 페어. 여러 개 고르면 그중 하나라도 겹치면 포함. */
  pairIds?: string[];
  /** 비우면 전체 종류 */
  kinds?: string[];
  /** 하나라도 겹치면 포함. 비우면 전체 */
  tags?: string[];
  /** YYYY-MM-DD, 이 날짜부터 */
  dateFrom?: string;
  /** YYYY-MM-DD, 이 날짜까지 */
  dateTo?: string;
  /** 비우면 공개·비밀번호 글 모두. 비공개는 항상 제외(방문자 규칙과 동일) */
  visibility?: Visibility[];
  sortOrder?: "desc" | "asc";
  /** 비우면 전체 개수 */
  limit?: number;
}

function sortByDate(posts: SyncedPostSummary[], order: ViewPresetFilter["sortOrder"]): SyncedPostSummary[] {
  const sign = order === "asc" ? 1 : -1;
  return [...posts].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") * sign);
}

/** 조건으로 글을 거르고 날짜순으로 정렬한다. */
export function applyViewPreset(posts: SyncedPostSummary[], filter: ViewPresetFilter): SyncedPostSummary[] {
  if (filter.postIds) {
    const picked = new Set(filter.postIds);
    // pairId는 페어 글 목록 위젯이 "이 페어 글만"으로 범위를 고정할 때 넘긴다.
    const result = posts.filter((p) => picked.has(p.id) && (!filter.pairId || p.pairId === filter.pairId));
    return sortByDate(result, filter.sortOrder);
  }

  let result = posts;

  if (filter.pairIds && filter.pairIds.length > 0) {
    result = result.filter((p) => p.pairId !== null && filter.pairIds!.includes(p.pairId));
  } else if (filter.pairId) {
    result = result.filter((p) => p.pairId === filter.pairId);
  }
  if (filter.kinds && filter.kinds.length > 0) {
    result = result.filter((p) => p.kind !== null && filter.kinds!.includes(p.kind));
  }
  if (filter.tags && filter.tags.length > 0) {
    result = result.filter((p) => p.tags.some((t) => filter.tags!.includes(t)));
  }
  if (filter.dateFrom) result = result.filter((p) => (p.date ?? "") >= filter.dateFrom!);
  if (filter.dateTo) result = result.filter((p) => (p.date ?? "") <= filter.dateTo!);
  if (filter.visibility && filter.visibility.length > 0) {
    result = result.filter((p) => filter.visibility!.includes(p.visibility));
  }

  const sorted = sortByDate(result, filter.sortOrder);
  return filter.limit ? sorted.slice(0, filter.limit) : sorted;
}

/** 편집 화면에서 체크돼 보일 글 id. 옛 조건으로 저장된 설정이면 지금 그 조건에 걸리는 글들. */
export function pickedPostIds(posts: SyncedPostSummary[], filter: ViewPresetFilter): string[] {
  return filter.postIds ?? applyViewPreset(posts, filter).map((p) => p.id);
}
