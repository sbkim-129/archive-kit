import type { StoredBlock } from "@/lib/notion/types";
import type { ImageContent } from "@/lib/render/block-content";
import type { ImageGroupDisplay } from "@/lib/layout/types";
import { RichText } from "../RichText";
import { fileUrl } from "@/config/paths";

const CONTAINER_CLASS: Record<ImageGroupDisplay, string> = {
  stack: "flex flex-col gap-3",
  gallery: "grid grid-cols-2 gap-2",
  slide: "flex gap-3 overflow-x-auto snap-x snap-mandatory",
};

const ITEM_CLASS: Record<ImageGroupDisplay, string> = {
  stack: "m-0",
  gallery: "m-0",
  slide: "m-0 w-[85%] shrink-0 snap-center",
};

/**
 * 연속된 이미지 블록. 뷰 설정(세로 나열/갤러리/슬라이드)은 글 꾸미기 데이터를 따른다.
 * 꾸미기 전 기본 상태에서는 세로로 나열한다. (DEV-SPEC 4·6장)
 */
export function ImageGroup({ items, display = "stack" }: { items: StoredBlock[]; display?: ImageGroupDisplay }) {
  return (
    <div className={`pa-images ${CONTAINER_CLASS[display]}`} data-display={display}>
      {items.map((item) => {
        const content = item.content as ImageContent;
        return (
          <figure key={item.id} className={`pa-image ${ITEM_CLASS[display]}`}>
            {content.blobPath || content.externalUrl ? (
              /* 못 옮긴 바깥 링크 사진은 원본 주소로 그려 본다(방문자 브라우저에서는 열릴 수도 있어서). */
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={content.blobPath ? fileUrl(content.blobPath) : content.externalUrl}
                alt=""
                loading="lazy"
                referrerPolicy={content.blobPath ? undefined : "no-referrer"}
                className="w-full rounded-sm"
              />
            ) : null}
            {content.caption?.length > 0 && (
              <figcaption className="mt-1.5 text-sm text-[var(--pa-ink-muted)]">
                <RichText items={content.caption} />
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}
