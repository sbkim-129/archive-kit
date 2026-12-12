import { Client } from "@notionhq/client";
import { countedFetch } from "@/lib/hosting/subrequests";

let client: Client | null = null;

/** 서버에서만 쓴다. NEXT_PUBLIC_ 아님. */
export function getNotionClient(): Client {
  if (client) return client;
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    throw new Error("NOTION_TOKEN 환경변수가 없습니다.");
  }
  // 너무 자주 부르면 노션이 잠깐 거절한다(429). 그때 기다렸다 다시 시도하는 횟수 — 동기화가 글을 몇 개씩 동시에
  // 처리해서(lib/sync/run-sync.ts) 기본값 2보다 조금 넉넉히 둔다.
  // 바깥 호출 수를 세려고 countedFetch로 부른다(lib/hosting/subrequests.ts).
  client = new Client({ auth: token, retry: { maxRetries: 4 }, fetch: countedFetch });
  return client;
}
