"use client";

import { useMemo, useState } from "react";
import type { SyncedPostSummary } from "@/lib/notion/types";
import { titleText } from "./view-templates";

/**
 * 종류 탭 목록: 위쪽 "전체 / 종류…" 탭을 눌러 방문자가 직접 걸러 보는 목록. 날짜·종류·제목·요약 한 줄씩.
 * "글 목록" 위젯의 "종류 탭 목록" 모양. (예전 "페어 글 목록" 위젯의 기본 모양이었다.)
 */
export function KindTabList({ posts }: { posts: SyncedPostSummary[] }) {
  const [activeKind, setActiveKind] = useState<string | null>(null);
  const kinds = useMemo(() => [...new Set(posts.map((p) => p.kind).filter((k): k is string => Boolean(k)))], [posts]);
  const filtered = activeKind ? posts.filter((p) => p.kind === activeKind) : posts;

  return (
    <>
      <div className="flex items-center justify-between border-b pb-3.5" style={{ borderColor: "var(--pa-line)" }}>
        <div className="flex gap-5 text-sm">
          <button
            type="button"
            onClick={() => setActiveKind(null)}
            style={{ color: activeKind === null ? "var(--pa-ink)" : "var(--pa-ink-faint)" }}
          >
            전체
          </button>
          {kinds.map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setActiveKind(kind)}
              style={{ color: activeKind === kind ? "var(--pa-ink)" : "var(--pa-ink-faint)" }}
            >
              {kind}
            </button>
          ))}
        </div>
        <span className="text-[13px]" style={{ color: "var(--pa-ink-faint)" }}>
          최신순
        </span>
      </div>

      <div className="flex flex-col">
        {filtered.length === 0 && (
          <p className="py-8 text-center text-sm" style={{ color: "var(--pa-ink-faint)" }}>
            글이 없어요.
          </p>
        )}
        {filtered.map((post) => (
          <a
            key={post.id}
            href={`/posts/${post.id}`}
            className="flex items-baseline gap-6 border-b py-4.5 no-underline"
            style={{ borderColor: "#F2F0EC", color: "var(--pa-ink)" }}
          >
            {/* 날짜·종류 칸은 줄어들거나 줄바꿈되지 않게 고정해서 줄마다 열이 맞게 한다. */}
            <span className="w-[88px] shrink-0 whitespace-nowrap text-[13px]" style={{ color: "var(--pa-ink-faint)" }}>
              {post.date ?? ""}
            </span>
            <span className="w-[72px] shrink-0 truncate text-[13px]" style={{ color: "var(--pa-ink-muted)" }}>
              {post.kind ?? ""}
            </span>
            {/* 제목이 남는 폭을 다 쓰고, 그래도 넘치면 줄바꿈 대신 … 으로 줄인다. */}
            <span className="min-w-0 flex-1 truncate text-[15px]" title={titleText(post)}>
              {titleText(post)}
            </span>
            {/* 요약은 있을 때만, 최대 폭 안에서 줄어든다(예전엔 비어 있어도 260px를 차지해 제목이 줄바꿈됐다). */}
            {post.summary && (
              <span
                className="max-w-[260px] min-w-0 shrink truncate text-[13px]"
                style={{ color: "var(--pa-ink-faint)" }}
              >
                {post.summary}
              </span>
            )}
          </a>
        ))}
      </div>
    </>
  );
}
