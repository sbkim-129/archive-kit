import type { NextConfig } from "next";
import { readWranglerVars } from "./src/lib/hosting/wrangler-vars";

/** lib/auth/session.ts의 쿠키 이름과 같아야 한다. */
const ADMIN_COOKIE = "pa_admin_session";
const VIEWER_COOKIE = "pa_viewer_session";

/**
 * 사진 주소 `/api/file/<경로>`를 Supabase 공개 저장소(lib/storage/files.ts의 FILES_BUCKET)의 같은 경로로
 * 이어준다. 클라우드플레어에서는 이 연결도 Worker가 한다 — 사진을 열 때마다 Worker 요청 1번(무료 하루 10만 번)과
 * Supabase 내려받기(무료 한 달 5GB)를 쓴다(페이지 그리기보다는 훨씬 가볍다). 주소는 계속 우리 사이트 주소라서, 저장된 데이터
 * (글 본문 HTML 블록 속 주소 등)를 고칠 필요가 없고 HTML 블록의 CSP(img-src 'self')도 그대로 통과한다.
 * SUPABASE_URL이 비어 있으면 이 규칙이 빠진다 — 그때는 사진이 안 보인다.
 */
// 빌드 환경변수가 있으면 그걸, 없으면 wrangler.jsonc의 vars를 쓴다(설정값을 한 파일에만 적으면 되게).
const SUPABASE_URL = (process.env.SUPABASE_URL || readWranglerVars().SUPABASE_URL || "").trim().replace(/\/+$/, "");
const fileRewrites = SUPABASE_URL
  ? [{ source: "/api/file/:path*", destination: `${SUPABASE_URL}/storage/v1/object/public/site-files/:path*` }]
  : [];

const nextConfig: NextConfig = {
  /**
   * 모든 응답에 붙이는 헤더. 검색엔진 차단 + 기본 보안 설정.
   *
   * 검색엔진에 안 걸리게: 모든 응답(페이지·사진·API)에 "색인하지 마세요" 표시를 붙인다. 페이지 안의
   * <meta name="robots">(app/layout.tsx)와 같은 뜻이고, 사진처럼 meta를 못 넣는 파일까지 막는다.
   * robots.txt로 로봇 출입 자체를 막지는 않는다 — 그러면 이 표시를 못 읽어서 오히려 주소만 검색에
   * 남을 수 있고, 카카오톡·디스코드 링크 미리보기도 깨질 수 있다.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noimageindex" },
          // 다른 사이트가 우리 화면을 몰래 감싸 띄우지 못하게(클릭재킹 방지). 우리 사이트 안에서만 허용.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          // 파일 종류를 위장해서 실행하는 걸 막는다.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // 다른 사이트로 나갈 때 주소 전체 대신 사이트 이름만 알려준다(유튜브 재생에 필요한 만큼은 남김).
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // 쓰지 않는 기기 권한은 꺼 둔다(유튜브 재생에 필요한 자동재생 등은 건드리지 않음).
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
    ];
  },
  /**
   * 방문자 페이지(홈·페어·글)는 누구에게나 똑같은 모습을 미리 만들어 두고 CDN에서 바로 내준다.
   * 로그인 표시(쿠키)가 있는 사람만 주소는 그대로 둔 채 /live/... 페이지로 보내서, 그 사람에 맞게
   * 요청마다 새로 만든다(편집 버튼, 숨김 글, 비밀번호 글 본문). 쿠키가 가짜여도 /live 페이지가
   * 서명을 다시 확인하므로, 여기서는 쿠키가 "있는지"만 본다.
   */
  async rewrites() {
    const admin = [{ type: "cookie" as const, key: ADMIN_COOKIE }];
    const viewer = [{ type: "cookie" as const, key: VIEWER_COOKIE }];
    return {
      beforeFiles: [
        ...fileRewrites,
        // 순서가 중요하다: 로그인 표시가 있으면 먼저 /live로 보내고, 없으면 아래 줄이 방문자용 홈으로 보낸다.
        { source: "/", has: admin, destination: "/live" },
        { source: "/", destination: "/home/public" },
        { source: "/pairs/:pairId", has: admin, destination: "/live/pairs/:pairId" },
        { source: "/posts/:postId", has: admin, destination: "/live/posts/:postId" },
        { source: "/posts/:postId", has: viewer, destination: "/live/posts/:postId" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
