import { collectPaginatedAPI, isFullBlock, isFullPage } from "@notionhq/client";
import type { BlockObjectResponse, PageObjectResponse } from "@notionhq/client";
import { getNotionClient } from "./client";
import {
  notificationDataSourceId,
  pairDataSourceId,
  postDataSourceId,
  POST_PROPS,
  POST_STATUS_PUBLISHED,
} from "@/config/notion";

/** 페어 DB의 모든 페이지를 가져온다. */
export async function listAllPairPages(): Promise<PageObjectResponse[]> {
  const notion = getNotionClient();
  const rows = await collectPaginatedAPI(notion.dataSources.query, {
    data_source_id: pairDataSourceId(),
  });
  return rows.filter(isFullPage);
}

/** 글 DB의 모든 페이지를 가져온다 (상태 무관 — 사라짐/해제 감지를 위해). */
export async function listAllPostPages(): Promise<PageObjectResponse[]> {
  const notion = getNotionClient();
  const rows = await collectPaginatedAPI(notion.dataSources.query, {
    data_source_id: postDataSourceId(),
  });
  return rows.filter(isFullPage);
}

/** 알림 DB의 모든 페이지를 가져온다 (상태 무관 — 사라짐/해제 감지를 위해). */
export async function listAllNotificationPages(): Promise<PageObjectResponse[]> {
  const notion = getNotionClient();
  const rows = await collectPaginatedAPI(notion.dataSources.query, {
    data_source_id: notificationDataSourceId(),
  });
  return rows.filter(isFullPage);
}

export function isPublished(page: PageObjectResponse): boolean {
  const prop = page.properties[POST_PROPS.status];
  if (!prop || prop.type !== "select") return false;
  return prop.select?.name === POST_STATUS_PUBLISHED;
}

export type NotionBlockNode = BlockObjectResponse & { children: NotionBlockNode[] };

/**
 * 블록을 어디까지 읽었는지. 부모 블록 ID마다 지금까지 읽은 자식 블록과, 다음에 읽을 쪽(cursor)을 적는다.
 * next가 ""이면 아직 처음부터, null이면 그 부모는 다 읽었다. (저장·불러오기는 lib/sync/block-checkpoint.ts)
 */
export interface BlockListProgress {
  lists: Record<string, { blocks: BlockObjectResponse[]; next: string | null }>;
  /** 이번에 새로 읽은 쪽이 있는지(저장할 필요가 있는지). */
  changed: boolean;
}

/** 한 부모 블록의 자식을 전부 읽는다. progress가 있으면 거기 적힌 데부터 이어서 읽고, 한 쪽 읽을 때마다 적는다. */
async function listChildren(blockId: string, progress?: BlockListProgress): Promise<BlockObjectResponse[]> {
  const notion = getNotionClient();
  let entry = progress?.lists[blockId];
  if (!entry) {
    entry = { blocks: [], next: "" };
    if (progress) progress.lists[blockId] = entry;
  }
  while (entry.next !== null) {
    const res = await notion.blocks.children.list({ block_id: blockId, start_cursor: entry.next || undefined });
    entry.blocks.push(...res.results.filter(isFullBlock));
    entry.next = res.has_more && res.next_cursor ? res.next_cursor : null;
    if (progress) progress.changed = true;
  }
  return entry.blocks;
}

/**
 * 페이지 블록을 재귀적으로 전부 가져온다. 자식이 있는 블록은 children도 채운다.
 * 블록이 아주 많은 글(긴 채팅 로그 등)은 무료 플랜의 바깥 호출 한도 안에 다 못 읽는다 — progress를 넘기면
 * 중간에 멈춰도 거기까지 읽은 것이 progress에 남아서, 다음 동기화가 처음부터가 아니라 이어서 읽는다.
 */
export async function listBlocksRecursive(blockId: string, progress?: BlockListProgress): Promise<NotionBlockNode[]> {
  const blocks = await listChildren(blockId, progress);

  const nodes: NotionBlockNode[] = [];
  for (const block of blocks) {
    const children = block.has_children ? await listBlocksRecursive(block.id, progress) : [];
    nodes.push({ ...block, children });
  }

  return nodes;
}
