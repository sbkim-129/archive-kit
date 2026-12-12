import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { countedFetch } from "@/lib/hosting/subrequests";

/**
 * Supabase 접근을 한곳에서 만든다. 서버에서만 쓰는 비밀 열쇠(service role / secret key)를 쓰므로
 * 이 파일은 서버 코드에서만 불러야 한다. 표는 전부 RLS(행 단위 잠금)를 켜고 규칙을 하나도 안 만들어서,
 * 공개 열쇠로는 아무것도 못 읽고 이 열쇠로만 읽고 쓸 수 있다. (supabase/schema.sql 참고)
 *
 * 환경변수는 설치 때 클라우드플레어 비밀값으로 넣는다(SETUP-FOR-AI.md). NEXT_PUBLIC_으로 시작하는 값은 쓰지 않는다.
 */
function supabaseUrl() {
  return process.env.SUPABASE_URL;
}

function supabaseKey() {
  return process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) {
    throw new Error("Supabase 환경변수(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)가 설정되지 않았어요.");
  }
  client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // 바깥 호출 수를 세려고 countedFetch로 부른다(lib/hosting/subrequests.ts).
    global: { fetch: countedFetch },
  });
  return client;
}
