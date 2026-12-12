import { INDEX_PATH, postPath, dailyBackupPath, monthlyBackupPath, BACKUP_STATE_PATH } from "@/config/paths";
import { readJson, writeJson } from "@/lib/storage/data-store";
import { INDEX_CACHE_TAG } from "@/lib/storage/index-cache";
import { POST_DOC_CACHE_TAG } from "@/lib/storage/post-cache";
import { readSupabaseBackup } from "@/lib/storage/supabase-backup";
import { refreshPublicPages } from "@/lib/cache/pages";
import { clearCache } from "@/lib/cache/data-cache";
import { listAllPairPages, listAllPostPages, isPublished, listBlocksRecursive } from "@/lib/notion/queries";
import { toSyncedPair } from "@/lib/notion/pairs";
import { getPostMeta } from "@/lib/notion/posts";
import type { IndexDocument, PostDocument, SyncedPostSummary, SyncStats } from "@/lib/notion/types";
import { copyCoverIfChanged } from "./copy-image";
import { SubrequestBudgetExhausted } from "@/lib/hosting/subrequests";
import { normalizeBlocks } from "./normalize-blocks";
import { mergeBlockTrees } from "./merge-blocks";
import { syncNotifications } from "./sync-notifications";
import { mapLimit } from "./map-limit";
import { withSyncLock } from "./sync-lock";
import { NOTIFICATIONS_CACHE_TAG } from "@/lib/notifications/store";
import type { PageObjectResponse } from "@notionhq/client";
import {
  budgetExhausted,
  openReserve,
  subrequestLimit,
  trackRefusals,
  withSubrequestBudget,
} from "@/lib/hosting/subrequests";
import { loadAssetManifest, saveAssetManifest } from "./asset-manifest";
import { clearBlockCheckpoint, loadBlockCheckpoint, saveBlockCheckpoint } from "./block-checkpoint";

/**
 * 글·페어를 동시에 몇 개씩 처리할지. 노션 API는 평균 초당 3회 정도까지라(넘으면 잠깐 쉬었다 다시 시도한다)
 * 많이 늘리지 않는다. 백업에서 본문 파일을 읽는 것은 노션이 아니라 저장소라 조금 더 늘린다.
 */
const NOTION_CONCURRENCY = 3;
const STORAGE_CONCURRENCY = 6;

/**
 * 바깥 호출 예산 중 마무리 단계(알림 DB 읽기, 하루 한 번 Supabase 백업 읽기, 잠금 풀기)를 위해 남겨 두는 몫.
 * 알림 1~2 + 백업 2 + 잠금 1에 여유를 더했다. (lib/hosting/subrequests.ts)
 */
const TAIL_RESERVE = 8;

/** 관리자 화면에 보여 줄 실패 글·경고는 이만큼까지만 적는다(목차 파일이 커지지 않게). */
const MAX_REPORTED = 20;

/**
 * 글을 동시에 몇 개 처리할지. 바깥 호출 예산이 작으면(무료 플랜) 하나씩 한다 — 여러 글이 예산을 나눠 쓰다가
 * 전부 중간에 멈추면 아무 글도 끝나지 않아 다음 번에도 똑같이 멈추기 때문이다. 하나씩 하면 매번 적어도 한 글은
 * 끝나거나(블록을 몇 쪽 더 읽어서, 사진을 몇 장 더 옮겨서) 앞으로 나아간다.
 */
function postConcurrency(): number {
  return subrequestLimit() >= 200 ? NOTION_CONCURRENCY : 1;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 매일 백업을 언제 시도했고 언제 성공했는지(R2 data/backups/state.json). */
interface BackupState {
  attemptDate?: string;
  lastSuccessDate?: string;
  /** 달마다 한 부 남기는 백업을 마지막으로 만든 달(YYYY-MM). */
  lastMonthly?: string;
  lastError?: string;
}

/**
 * 하루 한 번, 모든 글 본문 + 꾸미기·방명록을 한 파일로 백업한다. 그달의 첫 백업은 monthly에, 나머지는 daily에 둔다.
 *
 * 목차를 저장한 **뒤에** 부른다. 글이 많으면 백업이 무료 플랜의 계산 시간·메모리 한도에 걸려 요청이 통째로 끊길 수
 * 있는데(이건 try로 못 잡는다), 예전처럼 목차보다 먼저 하면 동기화가 매번 거기서 끊겨 목차가 영영 저장되지 않았다.
 * 시작할 때 "오늘 시도함"을 먼저 적어 두므로, 끊겨도 오늘은 다시 시도하지 않고 다음 동기화가 관리자 화면에 알린다.
 */
async function writeDailyBackup(
  state: BackupState,
  index: IndexDocument,
  /** 이번 동기화에서 새로 저장한 글 본문 — 저장소에서 다시 읽지 않는다. */
  docsInHand: ReadonlyMap<string, PostDocument>,
): Promise<string | null> {
  const dateKey = todayKey();
  const month = dateKey.slice(0, 7);
  await writeJson(BACKUP_STATE_PATH, { ...state, attemptDate: dateKey, lastError: undefined } satisfies BackupState);
  try {
    const ids = Object.keys(index.posts);
    const docs = await mapLimit(ids, STORAGE_CONCURRENCY, (id) =>
      docsInHand.has(id) ? Promise.resolve(docsInHand.get(id)!) : readJson<PostDocument>(postPath(id)),
    );
    const postDocs: Record<string, PostDocument | null> = Object.fromEntries(ids.map((id, i) => [id, docs[i]]));

    const monthly = state.lastMonthly !== month;
    await writeJson(monthly ? monthlyBackupPath(dateKey) : dailyBackupPath(dateKey), {
      snapshotAt: new Date().toISOString(),
      pairs: index.pairs,
      posts: index.posts,
      postDocs,
      // 사이트에서 만든 데이터(꾸미기·방명록). 노션에는 없어서 여기 담지 않으면 사본이 없다.
      supabase: await readSupabaseBackup(),
    });
    await writeJson(BACKUP_STATE_PATH, {
      attemptDate: dateKey,
      lastSuccessDate: dateKey,
      lastMonthly: monthly ? month : state.lastMonthly,
    } satisfies BackupState);
    return null;
  } catch (error) {
    const message = `오늘 백업을 만들지 못했어요: ${errorMessage(error)}`;
    console.error(message);
    await writeJson(BACKUP_STATE_PATH, { ...state, attemptDate: dateKey, lastError: message } satisfies BackupState).catch(
      () => undefined,
    );
    return message;
  }
}

/**
 * 노션 동기화 실행. (DEV-SPEC 3장)
 * - 상태=작성 완료인 글만 내용을 가져온다.
 * - last_edited_time이 바뀐 글만 다시 읽는다.
 * - 아무것도 삭제하지 않는다. hidden 표시만 한다.
 * - 한 번에 하나만 돈다(겹치면 SyncBusyError — lib/sync/sync-lock.ts).
 * - 바깥 호출 예산(클라우드플레어 무료 플랜 50번) 안에서만 일한다. 다 못 한 글은 예전 상태로 두고
 *   stats.remaining에 센다 — 다음 동기화가 "바뀐 글"로 다시 보고, 읽던 블록·옮긴 사진부터 이어서 한다.
 *   관리자 화면은 0이 될 때까지 다시 부른다.
 * - 글 하나가 오류로 실패해도 나머지는 계속한다(stats.failedPosts). 원본이 안 열리는 바깥 사진·커버는 빼고 계속한다(stats.warnings).
 */
export function runSync(): Promise<SyncStats> {
  return withSubrequestBudget(subrequestLimit(), TAIL_RESERVE, () => withSyncLock(syncOnce));
}

async function syncOnce(): Promise<SyncStats> {
  const [pairPages, postPages, previousIndex] = await Promise.all([
    listAllPairPages(),
    listAllPostPages(),
    readJson<IndexDocument>(INDEX_PATH),
  ]);

  const stats: SyncStats = { added: 0, updated: 0, hidden: 0, imagesCopied: 0, remaining: 0 };
  const warnings: string[] = [];
  const failedPosts: NonNullable<SyncStats["failedPosts"]> = [];
  const warn = (message: string) => {
    if (warnings.length < MAX_REPORTED) warnings.push(message);
  };

  /**
   * 커버 복사. 실패하면(원본이 안 열림, 저장소 문제 등) 예전 커버와 예전 원본 표시를 그대로 둔다 — 원본 표시가 노션과
   * 달라서 다음 동기화가 다시 해 본다. 바깥 호출 한도에 걸린 것은 그대로 던진다(trackRefusals가 처리).
   */
  async function copyCoverOrKeep(
    page: PageObjectResponse,
    prev: { coverPath: string | null; coverSourceKey?: string | null } | undefined,
    label: string,
  ) {
    try {
      return await copyCoverIfChanged(page, prev);
    } catch (error) {
      if (error instanceof SubrequestBudgetExhausted) throw error;
      warn(`${label}: 커버를 가져오지 못해 예전 커버를 그대로 뒀어요 (${errorMessage(error)})`);
      return { coverPath: prev?.coverPath ?? null, coverSourceKey: prev?.coverSourceKey ?? null, copied: false };
    }
  }

  const pairEntries = await mapLimit(pairPages, NOTION_CONCURRENCY, async (page) => {
    const prevPair = previousIndex?.pairs?.[page.id];
    const keepPrev = () =>
      [page.id, { ...toSyncedPair(page, prevPair?.coverPath ?? null), coverSourceKey: prevPair?.coverSourceKey ?? null }] as const;
    const outcome = await trackRefusals(() =>
      copyCoverOrKeep(page, prevPair, `페어 "${toSyncedPair(page, null).name}"`),
    );
    // 예산이 모자라 커버를 못 옮겼다 — 이번엔 예전 커버(없으면 커버 없이)로 두고 다음 동기화에서 다시 한다.
    // 이름·관계 같은 속성은 노션 응답에 이미 있으니 새 값으로 둔다.
    if (outcome.refused || "error" in outcome) return keepPrev();
    const cover = outcome.result;
    if (cover?.copied) stats.imagesCopied += 1;
    return [page.id, { ...toSyncedPair(page, cover?.coverPath ?? null), coverSourceKey: cover?.coverSourceKey ?? null }] as const;
  });
  const pairs: IndexDocument["pairs"] = Object.fromEntries(pairEntries);

  const previousPosts = previousIndex?.posts ?? {};
  /** 이번에 새로 저장한 본문(백업에서 다시 읽지 않으려고). */
  const docsInHand = new Map<string, PostDocument>();

  /**
   * 글 하나. 끝내지 못하면 null — 그 글은 예전 요약을 그대로 둔다(새 글이면 아직 목차에 안 넣는다).
   * 예전 요약의 lastEditedTime이 노션과 달라서 다음 동기화가 다시 처리한다.
   * - 예산이 모자라서면 stats.remaining에 센다(조금이라도 나아갔으면 stats.progressed에도).
   * - 오류면 stats.failedPosts에 적고 다른 글은 계속한다. 예전엔 글 하나의 오류로 동기화 전체가 멈췄다.
   */
  async function syncPostWithinBudget(page: PageObjectResponse): Promise<SyncedPostSummary | null> {
    const progress = { made: false };
    const outcome = await trackRefusals(() => syncPost(page, progress));
    if (outcome.refused) {
      stats.remaining = (stats.remaining ?? 0) + 1;
      if (progress.made) stats.progressed = (stats.progressed ?? 0) + 1;
      return null;
    }
    if ("error" in outcome) {
      console.error("글 동기화 실패", page.id, outcome.error);
      if (failedPosts.length < MAX_REPORTED) {
        failedPosts.push({ id: page.id, title: getPostMeta(page).title || "(제목 없음)", error: errorMessage(outcome.error) });
      }
      return null;
    }
    return outcome.result ?? null;
  }

  async function syncPost(page: PageObjectResponse, progress: { made: boolean }): Promise<SyncedPostSummary> {
    const prevSummary = previousPosts[page.id];
    const meta = getPostMeta(page);

    if (!isPublished(page)) {
      const wasHidden = prevSummary?.hidden ?? false;
      if (!wasHidden) stats.hidden += 1;
      return {
        id: page.id,
        ...meta,
        coverPath: prevSummary?.coverPath ?? null,
        coverSourceKey: prevSummary?.coverSourceKey ?? null,
        lastEditedTime: page.last_edited_time,
        hidden: true,
        hiddenReason: "작성 완료 해제",
      };
    }

    // 속성(제목·페어 연결·태그·날짜·커버 등)은 API 응답에서 바로 얻을 수 있어 가볍다 — 매번 새로 반영한다.
    // last_edited_time만 보고 건너뛰면 안 되는 이유: 관계(페어↔글)를 상대 페이지 쪽에서 편집하면
    // 이 글 페이지 자신의 last_edited_time은 그대로일 때가 있어서, "안 바뀐 것"으로 잘못 판단해
    // 페어 연결·커버가 영영 예전 값으로 남아있는 문제가 있었다.
    const label = `글 "${meta.title || "(제목 없음)"}"`;
    const cover = await copyCoverOrKeep(page, prevSummary, label);
    if (cover?.copied) stats.imagesCopied += 1;

    // 본문(블록)은 노션 API 호출이 많이 들어서, 진짜 안 바뀌었을 때만 건너뛴다.
    const blocksUpToDate =
      prevSummary && !prevSummary.hidden && prevSummary.lastEditedTime === page.last_edited_time;

    if (!blocksUpToDate) {
      // 예산이 이미 바닥났으면 노션을 부르지도 않고 다음 번으로 미룬다(trackRefusals가 거절로 본다).
      if (budgetExhausted()) throw new SubrequestBudgetExhausted();
      const [assets, checkpoint] = await Promise.all([
        loadAssetManifest(page.id),
        loadBlockCheckpoint(page.id, page.last_edited_time),
      ]);
      const counters = { imagesCopied: 0, assets, failedImages: [] as string[] };
      let saved = false;
      try {
        const blockNodes = await listBlocksRecursive(page.id, checkpoint.progress);
        const freshBlocks = await normalizeBlocks(page.id, blockNodes, counters);

        const prevDoc = await readJson<PostDocument>(postPath(page.id));
        const blocks = prevDoc ? mergeBlockTrees(prevDoc.blocks, freshBlocks) : freshBlocks;

        const doc: PostDocument = { id: page.id, lastEditedTime: page.last_edited_time, blocks };
        await writeJson(postPath(page.id), doc);
        docsInHand.set(page.id, doc);
        saved = true;
      } finally {
        // 중간에 멈춰도 그때까지 읽은 블록·옮긴 사진은 적어 둔다 — 다음 동기화가 거기서부터 이어서 한다.
        stats.imagesCopied += counters.imagesCopied;
        if (checkpoint.progress.changed || assets.changed) progress.made = true;
        await saveAssetManifest(assets);
        await (saved ? clearBlockCheckpoint(checkpoint) : saveBlockCheckpoint(checkpoint));
      }

      for (const failure of counters.failedImages) warn(`${label}: 바깥 링크 사진을 옮기지 못했어요 (${failure})`);
      if (prevSummary) stats.updated += 1;
      else stats.added += 1;
    }

    return {
      id: page.id,
      ...meta,
      coverPath: cover?.coverPath ?? prevSummary?.coverPath ?? null,
      coverSourceKey: cover?.coverSourceKey ?? prevSummary?.coverSourceKey ?? null,
      lastEditedTime: page.last_edited_time,
      hidden: false,
      hiddenReason: null,
    };
  }

  // 글은 몇 개씩 동시에 처리하고, 결과는 노션 순서 그대로 모은다.
  const summaries = await mapLimit(postPages, postConcurrency(), syncPostWithinBudget);
  const posts: IndexDocument["posts"] = {};
  for (const [i, summary] of summaries.entries()) {
    const id = postPages[i].id;
    if (summary) posts[id] = summary;
    else if (previousPosts[id]) posts[id] = previousPosts[id]; // 이번에 못 끝낸 글 — 예전 그대로
  }

  // 노션에서 페이지 자체가 사라진 글: 내용은 그대로 두고 숨김만 표시한다.
  for (const [id, prevSummary] of Object.entries(previousPosts)) {
    if (Object.hasOwn(posts, id)) continue;
    const wasHidden = prevSummary.hidden;
    posts[id] = { ...prevSummary, hidden: true, hiddenReason: "노션에서 사라짐" };
    if (!wasHidden) stats.hidden += 1;
  }

  if (failedPosts.length > 0) stats.failedPosts = failedPosts;
  if (warnings.length > 0) stats.warnings = warnings;

  // 여기부터는 마무리 — 남겨 둔 예산을 쓴다.
  openReserve();

  // 알림은 글과 따로 — 알림 DB를 못 읽어도(권한·속성 이름 변경 등) 글 동기화는 그대로 끝낸다.
  try {
    stats.notifications = await syncNotifications();
  } catch (error) {
    console.error("알림 동기화 실패", errorMessage(error));
    stats.notificationsError = "알림 DB를 읽지 못했어요. 노션에서 알림 DB에 사이트 연결 권한이 있는지 확인해 주세요.";
  }

  // 오늘 백업을 이미 시도했는데 실패했거나 중간에 끊겼으면(계산 시간 한도 등) 관리자 화면에 알린다. 다음 날 다시 해 본다.
  // (어제 실패한 것은 아래에서 오늘 다시 해 보고, 그 결과를 알린다.)
  const backupState = (await readJson<BackupState>(BACKUP_STATE_PATH).catch(() => null)) ?? {};
  if (backupState.attemptDate === todayKey() && backupState.attemptDate !== backupState.lastSuccessDate) {
    stats.backupError =
      backupState.lastError ??
      `${backupState.attemptDate} 백업이 중간에 끊겼어요. 글이 아주 많으면 무료 플랜의 계산 시간 한도에 걸릴 수 있어요. 글 동기화는 그대로 돼요.`;
  }
  const lastBackupDate = backupState.lastSuccessDate ?? previousIndex?.lastBackupDate ?? null;

  const index: IndexDocument = {
    syncedAt: new Date().toISOString(),
    pairs,
    posts,
    lastRun: stats,
    lastBackupDate,
  };
  await writeJson(INDEX_PATH, index);
  clearCache(INDEX_CACHE_TAG);
  clearCache(POST_DOC_CACHE_TAG);
  clearCache(NOTIFICATIONS_CACHE_TAG);
  refreshPublicPages();

  // 목차를 저장한 뒤에 백업한다(writeDailyBackup 설명). 오늘 이미 시도했으면 하지 않는다.
  const today = todayKey();
  if (backupState.attemptDate !== today && lastBackupDate !== today) {
    const backupError = await writeDailyBackup(backupState, index, docsInHand);
    if (backupError) {
      // 드문 경우라 목차를 한 번 더 저장해서 관리자 화면에 바로 보이게 한다.
      stats.backupError = backupError;
      await writeJson(INDEX_PATH, { ...index, lastRun: stats }).catch(() => undefined);
      clearCache(INDEX_CACHE_TAG);
    }
  }

  return stats;
}
