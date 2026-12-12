import type { Metadata } from "next";
import { PUBLIC_ACCESS } from "@/lib/auth/access";
import { PairView, pairMetadata } from "@/app/_views/pair";

/**
 * 방문자용 페어 페이지. 처음 누가 열 때 한 번 만들어서 저장해 두고 다음부터 그대로 내준다
 * (빈 배열 = 빌드 때는 아무것도 미리 만들지 않음). 동기화·꾸미기 저장 때 새로 만든다.
 * 로그인 표시가 있으면 next.config.ts의 rewrites가 /live/pairs/...로 보낸다.
 */
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ pairId: string }> }): Promise<Metadata> {
  return pairMetadata((await params).pairId);
}

export default async function PairPage({ params }: { params: Promise<{ pairId: string }> }) {
  return <PairView rawPairId={(await params).pairId} access={PUBLIC_ACCESS} />;
}
