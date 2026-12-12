import type { Metadata } from "next";
import { PUBLIC_ACCESS } from "@/lib/auth/access";
import { PostView, postMetadata } from "@/app/_views/post";

/**
 * 방문자용 글 페이지. 공개 글은 본문까지, 비밀번호 글은 입력창까지만 미리 만들어 둔다
 * (비공개·숨김 글은 방문자에겐 없는 페이지). 처음 누가 열 때 만들고 동기화·꾸미기 저장 때 새로 만든다.
 * 관리자나 비밀번호를 입력한 사람은 next.config.ts의 rewrites가 /live/posts/...로 보낸다.
 */
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ postId: string }> }): Promise<Metadata> {
  return postMetadata((await params).postId, PUBLIC_ACCESS);
}

export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  return <PostView rawPostId={(await params).postId} access={PUBLIC_ACCESS} />;
}
