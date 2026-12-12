import type { PageObjectResponse } from "@notionhq/client";
import { POST_PROPS, VISIBILITY, type Visibility } from "@/config/notion";
import {
  getDate,
  getMultiSelect,
  getNumber,
  getRelationIds,
  getRichText,
  getSelect,
  getTitle,
} from "./props";

export function getPostTitle(page: PageObjectResponse): string {
  return getTitle(page.properties, POST_PROPS.title);
}

export function getPostVisibility(page: PageObjectResponse): Visibility {
  const value = getSelect(page.properties, POST_PROPS.visibility);
  if (value === VISIBILITY.public) return VISIBILITY.public;
  if (value === VISIBILITY.password) return VISIBILITY.password;
  return VISIBILITY.private;
}

export function getPostMeta(page: PageObjectResponse) {
  const props = page.properties;
  const pairIds = getRelationIds(props, POST_PROPS.pair);
  return {
    title: getPostTitle(page),
    pairId: pairIds[0] ?? null,
    kind: getSelect(props, POST_PROPS.kind),
    tags: getMultiSelect(props, POST_PROPS.tags),
    date: getDate(props, POST_PROPS.date),
    summary: getRichText(props, POST_PROPS.summary),
    order: getNumber(props, POST_PROPS.order),
    visibility: getPostVisibility(page),
  };
}

/** 커버는 별도 속성 없이 노션 페이지 커버를 쓴다. (DEV-SPEC 2장) */
export function getCoverSourceUrl(page: PageObjectResponse): string | null {
  if (!page.cover) return null;
  if (page.cover.type === "external") return page.cover.external.url;
  if (page.cover.type === "file") return page.cover.file.url;
  return null;
}
