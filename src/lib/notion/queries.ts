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

/** 페이지 블록을 재귀적으로 전부 가져온다. 자식이 있는 블록은 children도 채운다. */
export async function listBlocksRecursive(blockId: string): Promise<NotionBlockNode[]> {
  const notion = getNotionClient();
  const rows = await collectPaginatedAPI(notion.blocks.children.list, {
    block_id: blockId,
  });
  const blocks = rows.filter(isFullBlock);

  const nodes: NotionBlockNode[] = [];
  for (const block of blocks) {
    const children = block.has_children ? await listBlocksRecursive(block.id) : [];
    nodes.push({ ...block, children });
  }

  return nodes;
}
