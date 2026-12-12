import { VISIBILITY } from "@/config/notion";
import type { SyncedPostSummary } from "./types";

/** 방문자(비관리자)에게 목록에 나타낼 수 있는 글인지. 비공개는 아예 목록에서도 뺀다. */
export function isListableForVisitor(post: SyncedPostSummary): boolean {
  return !post.hidden && post.visibility !== VISIBILITY.private;
}
