import type { PageObjectResponse } from "@notionhq/client";
import { PAIR_PROPS } from "@/config/notion";
import {
  getDate,
  getMultiSelect,
  getRelationIds,
  getRichText,
  getSelect,
  getTitle,
} from "./props";
import type { SyncedPair } from "./types";

export function toSyncedPair(page: PageObjectResponse, coverPath: string | null): SyncedPair {
  const props = page.properties;
  return {
    id: page.id,
    name: getTitle(props, PAIR_PROPS.name),
    userCharacter: getRichText(props, PAIR_PROPS.userCharacter),
    partnerCharacter: getRichText(props, PAIR_PROPS.partnerCharacter),
    relationship: getRichText(props, PAIR_PROPS.relationship),
    startDate: getDate(props, PAIR_PROPS.startDate),
    userBirthday: getDate(props, PAIR_PROPS.userBirthday),
    partnerBirthday: getDate(props, PAIR_PROPS.partnerBirthday),
    keywords: getMultiSelect(props, PAIR_PROPS.keywords),
    status: getSelect(props, PAIR_PROPS.status),
    postIds: getRelationIds(props, PAIR_PROPS.posts),
    coverPath,
  };
}
