import type { Metadata } from "next";
import { readVisitorAccess } from "@/lib/auth/access";
import { HomeView, homeMetadata } from "../_views/home";

/** 로그인 표시가 있는 사람용 홈(주소는 그대로 "/"). 쿠키를 읽으므로 요청마다 새로 만든다. */
export const dynamic = "force-dynamic";

export function generateMetadata(): Promise<Metadata> {
  return homeMetadata();
}

export default async function LiveHome() {
  return <HomeView access={await readVisitorAccess()} />;
}
