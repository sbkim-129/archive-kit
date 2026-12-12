import { notFound } from "next/navigation";
import { PUBLIC_ACCESS } from "@/lib/auth/access";
import { HomeView, homeMetadata } from "@/app/_views/home";

/**
 * 방문자용 홈. 주소 "/"는 next.config.ts의 rewrites가 여기(/home/public)로 보낸다.
 *
 * 왜 app/page.tsx가 아닌가: 그냥 두면 빌드할 때 홈을 미리 만들면서 저장소(Supabase·R2)를
 * 읽어야 해서, 저장소 없이 빌드하면 실패한다. 이렇게 [variant] 칸을 두고 빈 목록을 돌려주면
 * 빌드 때는 아무것도 안 만들고, 처음 누가 열 때 한 번 만들어 저장해 둔다(페어·글 페이지와 같은 방식).
 * 동기화나 꾸미기 저장 때 새로 만들고(lib/cache/pages.ts), 혹시 빠져도 1시간마다 한 번은 새로 만든다.
 * 관리자처럼 로그인 표시(쿠키)가 있으면 rewrites가 /live로 보내서 그때그때 만든다.
 */
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

export const generateMetadata = homeMetadata;

export default async function Home({ params }: { params: Promise<{ variant: string }> }) {
  if ((await params).variant !== "public") notFound();
  return <HomeView access={PUBLIC_ACCESS} />;
}
