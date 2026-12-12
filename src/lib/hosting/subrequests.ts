import { AsyncLocalStorage } from "node:async_hooks";

/**
 * 바깥 호출(노션·Supabase·남의 사이트) 횟수 세기.
 *
 * 클라우드플레어 무료 플랜은 요청 하나가 바깥 주소를 부를 수 있는 횟수가 50번이다(R2처럼 클라우드플레어 안의
 * 서비스는 따로 세고 훨씬 넉넉하다). 넘으면 그 뒤 호출이 전부 실패해서 동기화가 중간에 깨진다.
 * 그래서 동기화는 이 "예산" 안에서만 일하고, 남은 일은 다음 번에 이어서 한다(lib/sync/run-sync.ts).
 *
 * 노션·Supabase 연결과 사진 내려받기는 모두 countedFetch로 부른다. 예산 밖(방문자 페이지 등)에서는 세지 않는다.
 */

interface Budget {
  used: number;
  /** 지금 쓸 수 있는 한도. 마무리 단계에서는 남겨 둔 몫까지 연다(openReserve). */
  limit: number;
  total: number;
}

interface Scope {
  budget: Budget;
  /** 이 범위 안에서 한도 때문에 거절된 호출이 있었는지(글 하나를 다 처리했는지 확인용). */
  refused: boolean;
  parent?: Scope;
}

const scopes = new AsyncLocalStorage<Scope>();

/** 예산이 다 떨어져서 호출을 거절했다. */
export class SubrequestBudgetExhausted extends Error {
  constructor() {
    super("이번 동기화에서 쓸 수 있는 바깥 호출 횟수를 다 썼어요. 남은 일은 다음 동기화에서 이어서 해요.");
    this.name = "SubrequestBudgetExhausted";
  }
}

/**
 * 요청 하나가 쓸 수 있는 바깥 호출 수. 무료 플랜 50번. 유료 플랜(1000번)이면 환경변수 SYNC_SUBREQUEST_LIMIT로 늘린다.
 * 세지 못한 호출이 섞여도 넘지 않게 실제 한도보다 2 적게 잡는다.
 */
export function subrequestLimit(): number {
  const configured = Number(process.env.SYNC_SUBREQUEST_LIMIT);
  const limit = Number.isFinite(configured) && configured > 0 ? configured : 50;
  return Math.max(limit - 2, 5);
}

/** run 안의 바깥 호출을 센다. reserve만큼은 마무리 단계(openReserve 뒤)를 위해 남겨 둔다. */
export function withSubrequestBudget<T>(total: number, reserve: number, run: () => Promise<T>): Promise<T> {
  const budget: Budget = { used: 0, limit: Math.max(total - reserve, 0), total };
  return scopes.run({ budget, refused: false }, run);
}

/** 남겨 둔 몫까지 쓸 수 있게 연다(알림·백업·잠금 풀기 같은 마무리 단계). */
export function openReserve(): void {
  const scope = scopes.getStore();
  if (scope) scope.budget.limit = scope.budget.total;
}

/** 예산이 이미 바닥났는지(그러면 새 일을 시작하지 않는다). 예산 밖이면 false. */
export function budgetExhausted(): boolean {
  const scope = scopes.getStore();
  return Boolean(scope && scope.budget.used >= scope.budget.limit);
}

/** 지금까지 쓴 바깥 호출 수(예산 밖이면 0). */
export function subrequestsUsed(): number {
  return scopes.getStore()?.budget.used ?? 0;
}

/** run을 처리하는 동안 거절된 호출이 있었는지 함께 돌려준다. 오류를 삼키는 코드(미리보기 등) 뒤에서도 알 수 있게. */
export async function trackRefusals<T>(run: () => Promise<T>): Promise<{ result?: T; error?: unknown; refused: boolean }> {
  const parent = scopes.getStore();
  if (!parent) {
    try {
      return { result: await run(), refused: false };
    } catch (error) {
      return { error, refused: false };
    }
  }
  const scope: Scope = { budget: parent.budget, refused: false, parent };
  return scopes.run(scope, async () => {
    try {
      return { result: await run(), refused: scope.refused };
    } catch (error) {
      return { error, refused: scope.refused || error instanceof SubrequestBudgetExhausted };
    }
  });
}

/** fetch와 똑같이 쓰되, 예산 안이면 한 번으로 세고, 예산이 바닥났으면 부르지 않고 거절한다. */
export const countedFetch: typeof fetch = (input, init) => {
  const scope = scopes.getStore();
  if (scope) {
    if (scope.budget.used >= scope.budget.limit) {
      for (let s: Scope | undefined = scope; s; s = s.parent) s.refused = true;
      return Promise.reject(new SubrequestBudgetExhausted());
    }
    scope.budget.used += 1;
  }
  return fetch(input, init);
};
