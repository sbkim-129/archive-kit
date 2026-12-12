// 클라우드플레어가 실행하는 입구. Next.js 사이트(OpenNext가 만든 .open-next/worker.js)에
// 예약 실행(Cron)만 덧붙인다. 예약 시각은 wrangler.jsonc의 triggers.crons.
// @ts-expect-error -- 빌드(npm run build:cf) 뒤에 생기는 파일이다.
import handler from "./.open-next/worker.js";

interface Env {
  CRON_SECRET?: string;
}

interface Ctx {
  waitUntil(promise: Promise<unknown>): void;
}

const worker = {
  fetch: handler.fetch,

  /** 예약 시각마다 /api/cron/sync를 부른다(한 번에 다 못 하면 다음 예약 실행이 이어서 한다). */
  async scheduled(_event: unknown, env: Env, ctx: Ctx) {
    const request = new Request("https://cron.internal/api/cron/sync", {
      headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` },
    });
    ctx.waitUntil(
      handler.fetch(request, env, ctx).then(async (res: Response) => {
        if (!res.ok) console.error("예약 동기화 실패", res.status, await res.text());
      }),
    );
  },
};

export default worker;
