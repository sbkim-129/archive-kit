"use client";

import { useState } from "react";
import type { FriendLink } from "@/lib/decor";
import { Button, Field, TextInput } from "@/components/tool";
import { fileUrl } from "@/config/paths";

/**
 * 사이트 설정의 친구 링크 한 줄. "수정"을 누르면 링크 주소·이름·미리보기 이미지(그림 주소)를 바꿀 수 있다 —
 * 미리보기를 자동으로 못 가져온 사이트나, 가져온 그림이 마음에 안 들 때.
 */
export function FriendLinkRow({
  link,
  deleting,
  onDelete,
  onUpdated,
}: {
  link: FriendLink;
  deleting: boolean;
  onDelete: () => void;
  onUpdated: (link: FriendLink) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [url, setUrl] = useState(link.url);
  const [name, setName] = useState(link.name);
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEditing() {
    setUrl(link.url);
    setName(link.name);
    setImageUrl("");
    setError(null);
    setEditing(true);
  }

  async function save(extra: { removeImage?: boolean } = {}) {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/friend-links", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: link.id, url, name, imageUrl, ...extra }),
    });
    setSaving(false);
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      setError(body?.error ?? "수정에 실패했어요.");
      return;
    }
    onUpdated(body.link as FriendLink);
    setEditing(false);
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-2">
      <div className="flex items-center gap-3">
        {link.imagePath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fileUrl(link.imagePath)} alt="" className="h-10 w-10 shrink-0 rounded object-cover" />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[var(--tool-surface-2)] text-[10px] text-[var(--tool-ink-subtle)]">
            링크
          </div>
        )}
        <div className="flex min-w-0 flex-grow flex-col">
          <span className="truncate text-sm text-[var(--tool-ink)]">{link.name}</span>
          <span className="truncate text-xs text-[var(--tool-ink-subtle)]">{link.url}</span>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={startEditing}
            className="shrink-0 text-xs text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
          >
            수정
          </button>
        )}
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className="shrink-0 text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
        >
          삭제
        </button>
      </div>

      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          className="flex flex-col gap-2 border-t border-[var(--tool-hairline)] pt-2"
        >
          {error && <p className="text-xs text-red-400">{error}</p>}
          <Field label="링크 주소">
            <TextInput
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="bg-[var(--tool-surface-2)]"
            />
          </Field>
          <Field label="사이트 이름">
            <TextInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="이름"
              className="bg-[var(--tool-surface-2)]"
            />
          </Field>
          <Field label="이미지 주소">
            <TextInput
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="새 그림 주소(https://…png). 비우면 지금 이미지 그대로"
              className="bg-[var(--tool-surface-2)]"
            />
          </Field>
          <div className="flex items-center gap-2">
            {link.imagePath && (
              <button
                type="button"
                onClick={() => void save({ removeImage: true })}
                disabled={saving}
                className="text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
              >
                이미지 빼기
              </button>
            )}
            <div className="flex-grow" />
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={saving}>
              취소
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? "저장 중…" : "저장"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
