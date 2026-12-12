"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { IndexDocument } from "@/lib/notion/types";
import { Button } from "@/components/tool";

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "아직 없음";
  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Seoul",
  }).format(new Date(iso));
}

/**
 * 클라우드플레어 무료 플랜은 동기화 한 번에 바깥 호출을 50번까지만 할 수 있어서, 글이 많으면 서버가 일부만 하고
 * "남은 글 수"를 알려 준다(lib/sync/run-sync.ts). 0이 될 때까지 여기서 다시 부른다.
 * 아주 긴 글은 몇 번에 걸쳐 블록을 읽고 사진을 옮겨서, 그동안은 남은 글 수가 그대로여도 앞으로 나아간다(stats.progressed).
 * 남은 글 수도 그대로고 나아간 것도 없는 일이 몇 번 이어지면 멈추고 알린다.
 */
const MAX_ROUNDS = 200;
const MAX_STUCK_ROUNDS = 4;

const STAT_LABELS: { key: "added" | "updated" | "hidden" | "imagesCopied" | "notifications"; label: string }[] = [
  { key: "added", label: "추가" },
  { key: "updated", label: "수정" },
  { key: "hidden", label: "숨김 처리" },
  { key: "imagesCopied", label: "이미지 복사" },
  { key: "notifications", label: "알림(보내기)" },
];

export function SyncDashboard({ index }: { index: IndexDocument | null }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const allPosts = Object.values(index?.posts ?? {});
  const hiddenPosts = allPosts
    .filter((p) => p.hidden)
    .sort((a, b) => (a.lastEditedTime < b.lastEditedTime ? 1 : -1));
  const visiblePosts = allPosts
    .filter((p) => !p.hidden)
    .sort((a, b) => (a.lastEditedTime < b.lastEditedTime ? 1 : -1));

  async function handleSync() {
    setError(null);
    setSyncing(true);
    try {
      let lastRemaining = Infinity;
      let stuck = 0;
      for (let round = 1; round <= MAX_ROUNDS; round++) {
        const res = await fetch("/api/sync", { method: "POST" });
        const body = await res.json().catch(() => null);
        if (!res.ok || !body?.ok) {
          setError(body?.error ?? "동기화에 실패했어요.");
          return;
        }
        const remaining: number = body.stats?.remaining ?? 0;
        const progressed: number = body.stats?.progressed ?? 0;
        if (remaining === 0) break;
        stuck = remaining < lastRemaining || progressed > 0 ? 0 : stuck + 1;
        lastRemaining = remaining;
        if (stuck >= MAX_STUCK_ROUNDS) {
          setError(
            `남은 글 ${remaining}개가 더 줄지 않아요. 잠시 뒤 다시 눌러 보고, 그래도 같으면 설치 안내서의 "남은 글 N개가 더 줄지 않아요"를 확인해 주세요.`,
          );
          startTransition(() => router.refresh());
          return;
        }
        setProgress(`나눠서 동기화하는 중 · ${round}번째 끝, 남은 글 ${remaining}개`);
      }
      startTransition(() => router.refresh());
    } catch {
      // 노션 동기화는 시간이 오래 걸릴 수 있어서, 그 사이 네트워크가 끊기거나
      // 서버가 시간 제한에 걸리면 fetch 자체가 실패한다 — 화면에 아무 표시도
      // 없이 조용히 실패하면 버튼이 그냥 안 되는 것처럼 보이므로 여기서 알려준다.
      setError("동기화 요청이 도중에 끊겼어요. 네트워크 상태를 확인하고 다시 시도해주세요.");
    } finally {
      setSyncing(false);
      setProgress(null);
    }
  }

  async function handleRestore(id: string) {
    setRestoringId(id);
    setError(null);
    const res = await fetch(`/api/admin/posts/${id}/restore`, { method: "POST" });
    setRestoringId(null);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "복구에 실패했어요.");
      return;
    }
    startTransition(() => router.refresh());
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">관리자 · 동기화</span>
        <button onClick={handleLogout} className="text-sm text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]">
          로그아웃
        </button>
      </div>

      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">노션 동기화</h1>
          <p className="mt-2 text-sm text-[var(--tool-ink-subtle)]">
            마지막 실행 {formatDateTime(index?.syncedAt)} · 6시간마다 자동
          </p>
          {progress && <p className="mt-1 text-sm text-[var(--tool-ink-muted)]">{progress}</p>}
        </div>
        <Button
          onClick={handleSync}
          disabled={syncing || isPending}
          variant="primary"
          size="lg"
          className="px-4"
        >
          {syncing || isPending ? "동기화 중..." : "지금 동기화"}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {(index?.lastRun?.failedPosts?.length ?? 0) > 0 && (
        <div className="rounded-lg border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          <p className="font-medium">오류 때문에 못 가져온 글이 있어요. 예전 내용은 그대로 두고, 다음 동기화에서 다시 해 봐요.</p>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {index?.lastRun?.failedPosts?.map((failed) => (
              <li key={failed.id}>
                {failed.title} — <span className="break-all opacity-80">{failed.error}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(index?.lastRun?.warnings?.length ?? 0) > 0 && (
        <div className="rounded-lg border border-amber-900 bg-amber-950/40 px-4 py-3 text-sm text-amber-300">
          <p className="font-medium">
            가져오긴 했지만 일부를 못 옮긴 곳이 있어요. 원본 사진 주소가 열리는지 확인하고, 노션에서 그 사진을 바꾸면 다음 동기화 때 다시 옮겨요.
          </p>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {index?.lastRun?.warnings?.map((warning, i) => (
              <li key={i} className="break-all">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      )}

      {index?.lastRun?.backupError && (
        <div className="rounded-lg border border-amber-900 bg-amber-950/40 px-4 py-3 text-sm text-amber-300">
          {index.lastRun.backupError}
        </div>
      )}

      {index?.lastRun?.notificationsError && (
        <div className="rounded-lg border border-amber-900 bg-amber-950/40 px-4 py-3 text-sm text-amber-300">
          {index.lastRun.notificationsError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {STAT_LABELS.map(({ key, label }) => (
          <div
            key={key}
            className="rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-6"
          >
            <div className="text-xs text-[var(--tool-ink-subtle)]">{label}</div>
            <div className="mt-2 text-4xl font-semibold tracking-tight">
              {index?.lastRun?.[key] ?? 0}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-6">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
            동기화된 글 — 눌러서 바로 확인
          </span>
        </div>

        {visiblePosts.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--tool-ink-subtle)]">
            아직 없어요. 노션 글 DB에서 상태를 &quot;작성 완료&quot;로 바꾸고 다시 동기화해보세요.
          </p>
        ) : (
          <div className="flex flex-col">
            {visiblePosts.map((post) => (
              <a
                key={post.id}
                href={`/posts/${post.id}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 border-b border-[var(--tool-hairline)] py-3 last:border-b-0 hover:bg-[var(--tool-surface-2)]"
              >
                <span className="w-24 shrink-0 font-mono text-[13px] text-[var(--tool-ink-tertiary,#62666d)]">
                  {post.date ?? "-"}
                </span>
                <span className="flex-grow text-sm text-[var(--tool-ink-muted)]">
                  {post.title || "(제목 없음)"}
                </span>
                <span className="rounded-full bg-[var(--tool-surface-2)] px-2 py-0.5 text-xs text-[var(--tool-ink-muted)]">
                  {post.visibility}
                </span>
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-6">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
            숨김 글 — 삭제하지 않고 보관 중
          </span>
          <span className="text-xs text-[var(--tool-ink-tertiary,#62666d)]">
            꾸미기 데이터는 그대로 남아 있어요
          </span>
        </div>

        {hiddenPosts.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--tool-ink-subtle)]">숨겨진 글이 없어요.</p>
        ) : (
          <div className="flex flex-col">
            {hiddenPosts.map((post) => (
              <div
                key={post.id}
                className="flex items-center gap-4 border-b border-[var(--tool-hairline)] py-3 last:border-b-0"
              >
                <span className="w-24 shrink-0 font-mono text-[13px] text-[var(--tool-ink-tertiary,#62666d)]">
                  {post.date ?? "-"}
                </span>
                <span className="flex-grow text-sm text-[var(--tool-ink-muted)]">
                  {post.title || "(제목 없음)"}
                </span>
                <span className="rounded-full bg-[var(--tool-surface-2)] px-2 py-0.5 text-xs text-[var(--tool-ink-muted)]">
                  {post.hiddenReason}
                </span>
                <Button
                  onClick={() => handleRestore(post.id)}
                  disabled={restoringId === post.id}
                  size="sm"
                  className="text-sm font-medium"
                >
                  {restoringId === post.id ? "복구 중..." : "복구"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
