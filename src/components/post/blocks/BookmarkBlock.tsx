import type { BookmarkContent } from "@/lib/render/block-content";
import { RichText } from "../RichText";
import { fileUrl } from "@/config/paths";

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * 노션 북마크를 링크 미리보기 카드로 보여준다. 처음엔 아이프레임으로 페이지를 그대로 담아보려
 * 했지만, 트위터(X)처럼 자기 페이지가 다른 사이트의 아이프레임 안에서 열리는 걸 막아두는 곳이
 * 있어서(빈 화면으로만 보임) 동기화 때 읽어온 제목·설명·이미지로 카드를 만들고, 카드 전체를
 * 누르면 실제 주소로 새 탭이 열리는 방식으로 바꿨다.
 */
export function BookmarkBlock({ content }: { content: BookmarkContent }) {
  const host = hostnameOf(content.url);
  return (
    <a
      href={content.url}
      target="_blank"
      rel="noopener noreferrer"
      className="pa-bookmark my-4 flex items-stretch gap-4 overflow-hidden border no-underline"
      style={{
        borderColor: "var(--pa-line)",
        borderRadius: "var(--pa-radius)",
        boxShadow: "var(--pa-shadow)",
        backgroundColor: "var(--pa-paper)",
      }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-4 py-3.5">
        <span className="line-clamp-2 text-[15px] font-medium" style={{ color: "var(--pa-ink)" }}>
          {content.title || content.url}
        </span>
        {content.description && (
          <span className="line-clamp-2 text-[13px]" style={{ color: "var(--pa-ink-muted)" }}>
            {content.description}
          </span>
        )}
        {content.caption?.length > 0 && (
          <span className="text-[12px]" style={{ color: "var(--pa-ink-faint)" }}>
            <RichText items={content.caption} />
          </span>
        )}
        <span className="mt-auto flex items-center gap-1.5 truncate text-[12px]" style={{ color: "var(--pa-ink-faint)" }}>
          {host}
          <span style={{ color: "var(--pa-accent)" }}>바로가기 ↗</span>
        </span>
      </div>
      {content.imageBlobPath && (
        <div className="w-28 shrink-0 sm:w-40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fileUrl(content.imageBlobPath)} alt="" className="h-full w-full object-cover" />
        </div>
      )}
    </a>
  );
}
