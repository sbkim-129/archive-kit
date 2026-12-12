import type { Metadata } from "next";
import { readVisitorAccess } from "@/lib/auth/access";
import { PostView, postMetadata } from "@/app/_views/post";

/** 로그인 표시가 있는 사람용 글 페이지(주소는 그대로 /posts/...). 요청마다 새로 만든다. */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ postId: string }> }): Promise<Metadata> {
  const [{ postId }, access] = await Promise.all([params, readVisitorAccess()]);
  return postMetadata(postId, access);
}

export default async function LivePostPage({ params }: { params: Promise<{ postId: string }> }) {
  const [{ postId }, access] = await Promise.all([params, readVisitorAccess()]);
  return <PostView rawPostId={postId} access={access} />;
}
