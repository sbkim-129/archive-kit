import type { StoredBlock } from "@/lib/notion/types";

/**
 * 동기화는 아무것도 지우지 않는다 (DEV-SPEC 3장).
 * 새로 받아온 블록으로 내용을 갱신하되, 이번에 사라진 옛 블록은 지우지 않고 removed=true로 붙여 유지한다.
 */
export function mergeBlockTrees(oldBlocks: StoredBlock[], newBlocks: StoredBlock[]): StoredBlock[] {
  const oldById = new Map(oldBlocks.map((b) => [b.id, b]));
  const newIds = new Set(newBlocks.map((b) => b.id));

  const merged = newBlocks.map((block) => {
    const old = oldById.get(block.id);
    const oldChildren = old?.children ?? [];
    return {
      ...block,
      children: mergeBlockTrees(oldChildren, block.children),
    };
  });

  const removed = oldBlocks
    .filter((b) => !newIds.has(b.id))
    .map((b) => ({ ...b, removed: true }));

  return [...merged, ...removed];
}
