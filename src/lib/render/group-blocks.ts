import type { StoredBlock } from "@/lib/notion/types";

export type BlockGroup =
  | { kind: "single"; block: StoredBlock }
  | { kind: "list"; ordered: boolean; items: StoredBlock[] }
  | { kind: "images"; items: StoredBlock[] };

/** 연속된 목록/이미지 블록을 하나로 묶는다. 나머지는 그대로 하나씩. (DEV-SPEC 4장) */
export function groupBlocks(blocks: StoredBlock[]): BlockGroup[] {
  const visible = blocks.filter((b) => !b.removed);
  const groups: BlockGroup[] = [];

  let i = 0;
  while (i < visible.length) {
    const block = visible[i];

    if (block.type === "bulleted_list_item" || block.type === "numbered_list_item") {
      const ordered = block.type === "numbered_list_item";
      const items: StoredBlock[] = [];
      while (i < visible.length && visible[i].type === block.type) {
        items.push(visible[i]);
        i += 1;
      }
      groups.push({ kind: "list", ordered, items });
      continue;
    }

    if (block.type === "image") {
      const items: StoredBlock[] = [];
      while (i < visible.length && visible[i].type === "image") {
        items.push(visible[i]);
        i += 1;
      }
      groups.push({ kind: "images", items });
      continue;
    }

    groups.push({ kind: "single", block });
    i += 1;
  }

  return groups;
}
