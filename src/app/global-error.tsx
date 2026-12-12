"use client";

import { ErrorScreen } from "@/components/site/ErrorScreen";

/** 루트 레이아웃 자체에서 오류가 났을 때의 마지막 안전망. 사이트 CSS 없이 그려지므로 html/body부터 직접 둔다. */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, background: "#faf8f5", fontFamily: "system-ui, -apple-system, sans-serif" }}>
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
