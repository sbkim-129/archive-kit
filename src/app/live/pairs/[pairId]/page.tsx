import type { Metadata } from "next";
import { readVisitorAccess } from "@/lib/auth/access";
import { PairView, pairMetadata } from "@/app/_views/pair";

/** 로그인 표시가 있는 사람용 페어 페이지(주소는 그대로 /pairs/...). 요청마다 새로 만든다. */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ pairId: string }> }): Promise<Metadata> {
  return pairMetadata((await params).pairId);
}

export default async function LivePairPage({ params }: { params: Promise<{ pairId: string }> }) {
  const [{ pairId }, access] = await Promise.all([params, readVisitorAccess()]);
  return <PairView rawPairId={pairId} access={access} />;
}
