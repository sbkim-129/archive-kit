"use client";

import { ErrorScreen } from "@/components/site/ErrorScreen";

/** 페이지를 그리다 오류가 나면 보이는 화면. 루트 레이아웃은 살아 있어서 네비게이션 음악은 끊기지 않는다. */
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
