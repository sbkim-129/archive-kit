import type { Metadata } from "next";
import "./fonts.css";
import "./globals.css";
import { NavMusicProvider } from "@/components/site/NavMusicProvider";
import { ClientLinkNavigation } from "@/components/site/ClientLinkNavigation";
import { DomGuard } from "@/components/site/DomGuard";
import { DEFAULT_SITE_TITLE } from "@/config/site";
import { siteUrl } from "@/lib/hosting/site-url";

// 홈·페어·글 페이지가 각자 generateMetadata에서 사이트 이름·파비콘·오픈 그래프로 덮어쓴다.
// 여기서 노션을 부르면 정적으로 미리 만들어지는 _not-found 같은 페이지까지
// 빌드할 때 노션 접근이 필요해져서, 루트는 고정값만 둔다.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: DEFAULT_SITE_TITLE,
  description: "AI 캐릭터 채팅 로그와 페어별 서사를 보관하는 개인용 아카이브",
  // 개인 아카이브라 검색엔진 결과에 안 나오게 한다(모든 페이지가 이 값을 물려받는다). next.config.ts의
  // X-Robots-Tag 헤더와 짝 — robots.txt로 막지는 않는다(막으면 이 표시를 못 읽어 주소만 검색에 남을 수 있다).
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col">
        <DomGuard />
        <ClientLinkNavigation />
        <NavMusicProvider>{children}</NavMusicProvider>
      </body>
    </html>
  );
}
