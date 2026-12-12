import { blockCheckpointPath } from "@/config/paths";
import { readJson, writeJson } from "@/lib/storage/data-store";
import type { BlockListProgress } from "@/lib/notion/queries";

/**
 * 글 본문(블록)을 어디까지 읽었는지 R2에 적어 두고 다음 동기화에서 이어 읽기.
 *
 * 왜 필요한가: 무료 플랜은 동기화 한 번에 바깥 호출이 50번까지라, 블록이 수천 개인 채팅 로그나 토글이 많은 글은
 * 블록 목록을 읽는 것만으로 한도를 넘는다. 예전엔 매번 처음부터 다시 읽어서 그런 글이 영영 안 끝났고,
 * 글을 하나씩 처리하는 무료 플랜에서는 그 뒤의 글들까지 못 들어왔다.
 *
 * 노션에서 글을 고치면(last_edited_time이 바뀌면) 적어 둔 것을 버리고 처음부터 읽는다.
 */
interface StoredCheckpoint {
  lastEditedTime: string | null;
  lists: BlockListProgress["lists"];
}

export interface BlockCheckpoint {
  postId: string;
  lastEditedTime: string;
  progress: BlockListProgress;
  /** 저장소에 이어 읽을 기록이 남아 있었는지(다 읽고 나면 비운다). */
  stored: boolean;
}

export async function loadBlockCheckpoint(postId: string, lastEditedTime: string): Promise<BlockCheckpoint> {
  const saved = await readJson<StoredCheckpoint>(blockCheckpointPath(postId));
  const usable = saved?.lastEditedTime === lastEditedTime && saved.lists && Object.keys(saved.lists).length > 0;
  return {
    postId,
    lastEditedTime,
    progress: { lists: usable ? saved.lists : {}, changed: false },
    stored: Boolean(usable),
  };
}

/** 다 못 읽고 멈췄을 때: 이번에 더 읽은 것이 있으면 적어 둔다. */
export async function saveBlockCheckpoint(checkpoint: BlockCheckpoint): Promise<void> {
  if (!checkpoint.progress.changed) return;
  const stored: StoredCheckpoint = { lastEditedTime: checkpoint.lastEditedTime, lists: checkpoint.progress.lists };
  await writeJson(blockCheckpointPath(checkpoint.postId), stored);
  checkpoint.progress.changed = false;
  checkpoint.stored = true;
}

/**
 * 글을 다 저장했을 때: 남아 있던 기록을 빈 것으로 덮는다(파일을 지우지는 않는다). 남겨 두면 같은 수정 시각에
 * 다시 동기화할 일이 생겼을 때 예전 목록을 그대로 쓰게 될 수 있어서.
 */
export async function clearBlockCheckpoint(checkpoint: BlockCheckpoint): Promise<void> {
  if (!checkpoint.stored) return;
  const empty: StoredCheckpoint = { lastEditedTime: null, lists: {} };
  await writeJson(blockCheckpointPath(checkpoint.postId), empty);
  checkpoint.stored = false;
}
