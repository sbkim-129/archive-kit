"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * 한 페이지에서 최근(30초 안) 자동 복구를 몇 번 해봤는지. 새로고침해도 이어지게 sessionStorage에도 적는다.
 * 1번째: 페이지만 다시 받아오기(또는 옛 버전 문제면 바로 새로고침) → 2번째: 새로고침 → 그래도 안 되면 안내 카드.
 */
const RECOVER_WINDOW_MS = 30_000;
const MAX_AUTO_ATTEMPTS = 2;
const attemptsMemory = new Map<string, { count: number; at: number }>();

function readAttempts(key: string): number {
  let record = attemptsMemory.get(key);
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "null") as { count: number; at: number } | null;
    if (saved && (!record || saved.at > record.at)) record = saved;
  } catch {
    // 개인정보 보호 모드 등에서 sessionStorage가 막혀 있어도 메모리 기록으로 버틴다.
  }
  return record && Date.now() - record.at < RECOVER_WINDOW_MS ? record.count : 0;
}

function writeAttempts(key: string, count: number) {
  const record = { count, at: Date.now() };
  attemptsMemory.set(key, record);
  try {
    sessionStorage.setItem(key, JSON.stringify(record));
  } catch {
    // 위와 같음
  }
}

/**
 * 새 버전이 배포된 뒤 열려 있던 옛 페이지가 코드 조각·페이지 데이터를 못 받아오는 경우 — 새로고침하면 바로 낫는다.
 * (배포가 잦은 날엔 이게 오류 화면의 대부분이다.)
 */
function isStaleDeployError(error: Error) {
  return /ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Failed to fetch|Failed to find Server Action|unexpected response was received from the server|Connection closed/i.test(
    `${error.name} ${error.message}`,
  );
}

/**
 * 페이지를 그리다 오류가 났을 때 보여주는 화면(app/error.tsx, app/global-error.tsx가 같이 쓴다).
 * 처음 한 번은 조용히 스스로 복구를 시도한다: 옛 버전 문제면 새로고침, 그 밖엔 페이지를 다시 받아온다(retry).
 * 안내 카드는 1초 남짓 뒤에야 나타나서, 자동 복구가 되면 거의 보이지 않는다. 그래도 안 되면 버튼과 오류 코드를 보여준다.
 * global-error는 사이트 CSS 없이 그려지므로 스타일은 전부 인라인으로 쓴다.
 */
export function ErrorScreen({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    const key = `pa-error-recover:${window.location.pathname}`;
    const attempts = readAttempts(key);
    if (attempts >= MAX_AUTO_ATTEMPTS) return;
    writeAttempts(key, attempts + 1);
    // 옛 버전 문제거나 한 번 다시 받아와도 안 됐으면, 브라우저 새로고침으로 새 버전을 통째로 받는다.
    if (attempts > 0 || isStaleDeployError(error)) window.location.reload();
    else retry();
  }, [error, retry]);

  const code = error.digest ?? `${error.name}: ${error.message}`.slice(0, 120);
  const button: React.CSSProperties = {
    height: 34,
    padding: "0 14px",
    borderRadius: 8,
    border: "1px solid var(--pa-line, #e3ded6)",
    background: "var(--pa-bg, #faf8f5)",
    color: "var(--pa-ink, #2b2926)",
    fontSize: 13,
    cursor: "pointer",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
  };

  return (
    <div
      style={{
        minHeight: "60vh",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        boxSizing: "border-box",
        animation: "pa-error-fade 0.3s ease 1.2s both",
      }}
    >
      <style>{"@keyframes pa-error-fade{from{opacity:0}to{opacity:1}}"}</style>
      <div
        style={{
          maxWidth: 360,
          width: "100%",
          padding: 24,
          borderRadius: 14,
          border: "1px solid var(--pa-line, #e3ded6)",
          background: "var(--pa-paper, #ffffff)",
          color: "var(--pa-ink, #2b2926)",
          textAlign: "center",
          boxShadow: "0 6px 24px rgba(0,0,0,0.06)",
        }}
      >
        <div style={{ fontSize: 28 }}>🦔</div>
        <p style={{ margin: "8px 0 0", fontSize: 15, fontWeight: 600 }}>페이지를 잠깐 못 불러왔어요</p>
        <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--pa-ink-muted, #77726b)" }}>
          다시 시도해도 안 되면 잠시 뒤에 들러 주세요.
        </p>
        <div style={{ marginTop: 16, display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
          <button type="button" style={button} onClick={() => retry()}>
            다시 시도
          </button>
          <button type="button" style={button} onClick={() => window.location.reload()}>
            새로고침
          </button>
          <Link href="/" style={button}>
            홈으로
          </Link>
        </div>
        <p style={{ margin: "16px 0 0", fontSize: 10, color: "var(--pa-ink-faint, #a9a39a)", wordBreak: "break-all" }}>
          오류 코드: {code}
        </p>
      </div>
    </div>
  );
}
