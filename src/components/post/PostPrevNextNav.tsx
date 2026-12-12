interface PostNavTarget {
  id: string;
  title: string;
}

/** 글 상세 맨 아래, 같은 페어의 이전/다음 글(날짜순)로 바로 넘어갈 수 있는 이동 링크. */
export function PostPrevNextNav({ prev, next }: { prev: PostNavTarget | null; next: PostNavTarget | null }) {
  if (!prev && !next) return null;

  return (
    <>
      <div className="my-10 h-px" style={{ backgroundColor: "var(--pa-line)" }} />
      <nav className="pa-post-nav flex items-start justify-between gap-6 text-sm" style={{ color: "var(--pa-ink-muted)" }}>
        {prev ? (
          <a href={`/posts/${prev.id}`} className="min-w-0 no-underline hover:underline" style={{ color: "var(--pa-ink-muted)" }}>
            ← {prev.title || "(제목 없음)"}
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a
            href={`/posts/${next.id}`}
            className="min-w-0 text-right no-underline hover:underline"
            style={{ color: "var(--pa-ink-muted)" }}
          >
            {next.title || "(제목 없음)"} →
          </a>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
