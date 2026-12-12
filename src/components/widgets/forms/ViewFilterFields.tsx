"use client";

import { useState } from "react";
import type { SyncedPair, SyncedPostSummary } from "@/lib/notion/types";
import { VISIBILITY } from "@/config/notion";
import { applyViewPreset, pickedPostIds, type ViewPresetFilter } from "@/lib/widgets/view-preset";
import { Button, Select, TextInput } from "@/components/tool";

/**
 * 글 목록·연표·사진 위젯 설정에서 "보여줄 글"을 체크박스로 고르는 칸.
 * 고른 글은 날짜순(최신순/오래된순)으로 보인다. 새로 동기화된 글은 직접 체크해야 목록에 들어간다.
 * 예전에 조건(페어·태그·날짜 등)으로 저장된 설정은, 처음 열었을 때 그 조건에 걸리던 글들이 체크된 채로 보이고
 * 하나라도 바꾸면 체크 목록으로 바뀌어 저장된다.
 */
export function ViewFilterFields({
  filter,
  pairs,
  posts,
  onChange,
  showPairFilter = true,
}: {
  filter: ViewPresetFilter;
  pairs: SyncedPair[];
  /** 고를 수 있는 글. 페어가 정해진 위젯은 그 페어 글만 넘긴다. */
  posts: SyncedPostSummary[];
  onChange: (patch: Partial<ViewPresetFilter>) => void;
  /** 목록을 페어별로 좁혀 보는 버튼. 이미 페어가 정해진 위젯(페어 글 목록 등)에서는 숨긴다. */
  showPairFilter?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [pairView, setPairView] = useState<string>("");

  const picked = new Set(pickedPostIds(posts, filter));
  const pairName = new Map(pairs.map((p) => [p.id, p.name]));
  const sortOrder = filter.sortOrder ?? "desc";

  // 고르는 목록 자체도 날짜순(설정한 정렬과 같은 방향)으로 보여준다.
  const listed = applyViewPreset(posts, { sortOrder }).filter((p) => {
    if (pairView && p.pairId !== pairView) return false;
    const q = query.trim().toLowerCase();
    return !q || (p.title ?? "").toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q));
  });

  /** 체크 목록으로 저장한다. 예전 조건 값은 지워서 체크 목록만 남긴다. */
  function commit(next: Set<string>) {
    onChange({
      postIds: posts.filter((p) => next.has(p.id)).map((p) => p.id),
      pairId: undefined,
      pairIds: undefined,
      kinds: undefined,
      tags: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      visibility: undefined,
      limit: undefined,
    });
  }

  function toggle(id: string) {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    commit(next);
  }

  function setMany(ids: string[], on: boolean) {
    const next = new Set(picked);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    commit(next);
  }

  const listedIds = listed.map((p) => p.id);
  const pairsWithPosts = pairs.filter((pair) => posts.some((p) => p.pairId === pair.id));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-2">
        <span className="text-sm text-[var(--tool-ink-muted)]">
          보여줄 글 <span className="text-[var(--tool-ink)]">{picked.size}개</span> 선택
        </span>
        <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
          정렬
          <Select size="sm"
            value={sortOrder}
            onChange={(e) => onChange({ sortOrder: e.target.value as "desc" | "asc" })}
            className="text-xs"
          >
            <option value="desc">최신순</option>
            <option value="asc">오래된순</option>
          </Select>
        </label>
      </div>

      <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="제목·태그로 찾기" />

      {showPairFilter && pairsWithPosts.length > 1 && (
        <Select value={pairView} onChange={(e) => setPairView(e.target.value)}>
          <option value="">모든 페어의 글 보기</option>
          {pairsWithPosts.map((pair) => (
            <option key={pair.id} value={pair.id}>
              {pair.name}의 글만 보기
            </option>
          ))}
        </Select>
      )}

      <div className="flex items-center gap-1.5">
        <Button size="xs" className="h-7 px-2" disabled={listed.length === 0} onClick={() => setMany(listedIds, true)}>
          {query || pairView ? "보이는 글 모두 체크" : "모두 체크"}
        </Button>
        <Button
          size="xs"
          className="h-7 px-2"
          disabled={!listedIds.some((id) => picked.has(id))}
          onClick={() => setMany(listedIds, false)}
        >
          {query || pairView ? "보이는 글 모두 해제" : "모두 해제"}
        </Button>
      </div>

      <div className="flex max-h-80 flex-col overflow-y-auto rounded-lg border border-[var(--tool-hairline)]">
        {listed.length === 0 ? (
          <p className="p-3 text-sm text-[var(--tool-ink-subtle)]">
            {posts.length === 0 ? "고를 수 있는 글이 없어요." : "찾는 글이 없어요."}
          </p>
        ) : (
          listed.map((post) => {
            const meta = [post.date, showPairFilter && post.pairId ? pairName.get(post.pairId) : null, post.kind]
              .filter(Boolean)
              .join(" · ");
            return (
              <label
                key={post.id}
                className="flex cursor-pointer items-start gap-2.5 border-b border-[var(--tool-hairline)] px-3 py-2 last:border-b-0 hover:bg-[var(--tool-surface-2)]"
              >
                <input
                  type="checkbox"
                  checked={picked.has(post.id)}
                  onChange={() => toggle(post.id)}
                  className="mt-0.5 shrink-0"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm text-[var(--tool-ink)]">
                    {post.title || "(제목 없음)"}
                    {post.visibility !== VISIBILITY.public && (
                      <span className="ml-1.5 text-[11px] text-[var(--tool-ink-subtle)]">· {post.visibility}</span>
                    )}
                    {post.hidden && <span className="ml-1.5 text-[11px] text-[var(--tool-ink-subtle)]">· 숨김</span>}
                  </span>
                  {meta && <span className="truncate text-xs text-[var(--tool-ink-subtle)]">{meta}</span>}
                </span>
              </label>
            );
          })
        )}
      </div>
      <p className="text-xs leading-relaxed text-[var(--tool-ink-subtle)]">
        새로 동기화된 글은 여기서 체크해야 목록에 나와요. 비공개·숨김 글은 체크해도 방문자에게는 안 보여요.
      </p>
    </div>
  );
}
