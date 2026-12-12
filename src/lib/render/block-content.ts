import type { ApiColor, RichTextItemResponse } from "@notionhq/client";

export interface TextLikeContent {
  rich_text: RichTextItemResponse[];
  color?: ApiColor;
}

export interface HeadingContent extends TextLikeContent {
  is_toggleable?: boolean;
}

export interface CalloutContent extends TextLikeContent {
  icon: { type: "emoji"; emoji: string } | { type: "external"; external: { url: string } } | null;
}

export interface ToDoContent extends TextLikeContent {
  checked: boolean;
}

export interface ImageContent {
  /** 사진 저장소에 옮긴 경로. 원본이 안 열려서 못 옮긴 바깥 링크 사진이면 null(그때는 externalUrl). */
  blobPath: string | null;
  contentType: string | null;
  /** 못 옮긴 바깥 링크 사진의 원본 주소(lib/sync/normalize-blocks.ts). */
  externalUrl?: string;
  caption: RichTextItemResponse[];
}

export interface HtmlContent {
  language: "html";
  html: string;
  caption: RichTextItemResponse[];
}

export interface CodeContent {
  rich_text: RichTextItemResponse[];
  language: string;
  caption: RichTextItemResponse[];
}

export interface BookmarkContent {
  url: string;
  caption: RichTextItemResponse[];
  /** 동기화 때 읽어온 og:title 등. 못 가져왔으면 비어 있다. */
  title?: string;
  description?: string;
  imageBlobPath?: string;
}

export function asTextLike(content: unknown): TextLikeContent | null {
  const c = content as TextLikeContent | null;
  return c && Array.isArray(c.rich_text) ? c : null;
}
