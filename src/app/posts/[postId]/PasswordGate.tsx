"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PasswordGate() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/viewer/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });

    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "비밀번호가 올바르지 않아요.");
      return;
    }

    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-[400px] flex-col items-center gap-4 px-6 py-32 text-center">
      <p className="text-sm text-[var(--pa-ink-muted)]">비밀번호가 있어야 볼 수 있는 글이에요.</p>
      <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="비밀번호"
          className="h-10 rounded-sm border px-3 text-sm outline-none"
          style={{ borderColor: "var(--pa-line)" }}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading || !password}
          className="h-10 rounded-sm text-sm font-medium disabled:opacity-50"
          style={{ backgroundColor: "var(--pa-accent-filled)", color: "var(--pa-button-ink, #fff)" }}
        >
          {loading ? "확인 중..." : "확인"}
        </button>
      </form>
    </div>
  );
}
