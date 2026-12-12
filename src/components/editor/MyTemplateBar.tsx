"use client";

import { useState } from "react";
import type { MyLayoutTemplate, MyTemplateKind } from "@/lib/layout/types";
import { MY_TEMPLATE_NAME_MAX, MY_TEMPLATES_MAX } from "@/lib/layout/my-templates";
import { Button, TextInput } from "@/components/tool";

const chipClass =
  "flex h-8 items-center gap-1 rounded-full border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] pr-1 pl-3 text-xs text-[var(--tool-ink-muted)] hover:border-[var(--tool-primary)] hover:text-[var(--tool-ink)]";
/**
 * "내 템플릿"(직접 짠 칸 모양) 목록을 들고 저장 API를 부른다. 페이지 저장 버튼과 상관없이 바로 저장된다
 * (홈·페어 어디서 저장해도 같은 목록).
 */
export function useMyTemplates(initial: MyLayoutTemplate[]) {
  const [templates, setTemplates] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function persist(next: MyLayoutTemplate[]) {
    const prev = templates;
    setTemplates(next);
    setError(null);
    const res = await fetch("/api/admin/layout-templates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ templates: next }),
    }).catch(() => null);
    if (!res?.ok) {
      setTemplates(prev);
      setError("내 템플릿을 저장하지 못했어요. 잠시 뒤 다시 해 주세요.");
    }
  }

  return {
    templates,
    error,
    add(t: Omit<MyLayoutTemplate, "id">) {
      return persist([...templates, { ...t, id: crypto.randomUUID().slice(0, 12) }]);
    },
    remove(id: string) {
      return persist(templates.filter((t) => t.id !== id));
    },
  };
}
export type MyTemplates = ReturnType<typeof useMyTemplates>;

/**
 * 칸 모양 설정 옆의 "내 템플릿" 줄: 저장해 둔 모양을 눌러 쓰고(×로 지우기), 지금 직접 짠 모양을 이름 붙여 저장한다.
 */
export function MyTemplateBar({
  kind,
  store,
  onApply,
  current,
  label = "내 템플릿",
}: {
  kind: MyTemplateKind;
  label?: string;
  store: MyTemplates;
  onApply: (t: MyLayoutTemplate) => void;
  /** 지금 직접 짠 모양(저장할 것). 없으면 저장 칸을 안 보인다. */
  current: Omit<MyLayoutTemplate, "id" | "name"> | null;
}) {
  const [name, setName] = useState("");
  const mine = store.templates.filter((t) => t.kind === kind);
  if (mine.length === 0 && !current) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-[var(--tool-ink-subtle)]">{label}</span>
      {mine.map((t) => (
        <span key={t.id} className={chipClass}>
          <button type="button" onClick={() => onApply(t)} title="이 모양으로 바꾸기">
            ★ {t.name}
          </button>
          <button
            type="button"
            aria-label={`${t.name} 지우기`}
            title="내 템플릿에서 지우기"
            onClick={() => window.confirm(`내 템플릿 "${t.name}"을(를) 지울까요?`) && store.remove(t.id)}
            className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--tool-ink-subtle)] hover:text-red-400"
          >
            ×
          </button>
        </span>
      ))}
      {current && (
        <form
          className="flex items-center gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            void store.add({ ...current, name: name.trim() });
            setName("");
          }}
        >
          <TextInput
            size="sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름 붙여 저장"
            maxLength={MY_TEMPLATE_NAME_MAX}
            aria-label="내 템플릿 이름"
            className="w-36 text-xs"
          />
          <Button type="submit" disabled={!name.trim() || store.templates.length >= MY_TEMPLATES_MAX}>
            내 템플릿으로 저장
          </Button>
        </form>
      )}
      {store.error && <span className="text-[11px] text-red-400">{store.error}</span>}
    </div>
  );
}
