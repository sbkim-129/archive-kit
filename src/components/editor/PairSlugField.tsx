"use client";

import { useState } from "react";
import { PAIR_SLUG_MAX, tidyPairSlug } from "@/lib/pairs/slug";
import { Button, TextInput } from "@/components/tool";

/**
 * 페어 편집 화면 위쪽의 "페어 주소" 칸(/pairs/<주소 이름>). 페이지 저장 버튼과 상관없이 "주소 저장"을 누르면 바로 저장된다.
 * 비우고 저장하면 원래 노션 ID 주소로 돌아간다. 원래 ID 주소로 들어와도 주소 이름 주소로 옮겨진다.
 */
export function PairSlugField({ pairId, initialSlug }: { pairId: string; initialSlug: string | null }) {
  const [saved, setSaved] = useState(initialSlug ?? "");
  const [draft, setDraft] = useState(initialSlug ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const next = tidyPairSlug(draft);

  async function save() {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/pair-slug", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pairId, slug: next }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setMessage({ ok: false, text: body?.error ?? "저장하지 못했어요. 잠시 뒤 다시 해 주세요." });
      return;
    }
    setSaved(next);
    setDraft(next);
    setMessage({
      ok: true,
      text: next ? "저장했어요. 새 주소로 바로 열려요." : "주소 이름을 지웠어요. 원래 주소로 열려요.",
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] px-4 py-3">
      <span className="shrink-0 text-xs text-[var(--tool-ink-subtle)]">페어 주소</span>
      <span className="font-mono text-xs text-[var(--tool-ink-muted)]">/pairs/</span>
      <TextInput
        size="sm"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && next !== saved && !busy && save()}
        placeholder="예: denz"
        maxLength={PAIR_SLUG_MAX + 10}
        aria-label="페어 주소 이름"
        className="w-48 font-mono text-xs"
      />
      <Button onClick={save} disabled={busy || next === saved}>
        {busy ? "저장 중…" : "주소 저장"}
      </Button>
      {message ? (
        <span className={`text-[11px] ${message.ok ? "text-[var(--tool-ink-muted)]" : "text-red-400"}`}>
          {message.text}
        </span>
      ) : (
        <span className="text-[11px] text-[var(--tool-ink-subtle)]">
          영문 소문자·숫자·-만, 2~{PAIR_SLUG_MAX}자. 비우고 저장하면 원래 주소로 돌아가요. 원래 주소도 계속 열려요.
        </span>
      )}
    </div>
  );
}
