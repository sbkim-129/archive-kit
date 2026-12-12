"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { FriendLink, SiteSettings } from "@/lib/decor";
import { MusicPlaylistFields } from "@/components/widgets/forms/MusicPlaylistFields";
import { NAV_MUSIC_DEFAULT_SKIN } from "@/components/site/NavMusicProvider";
import { Button, Field, TextArea, TextInput, ToolRoot } from "@/components/tool";
import { fileUrl } from "@/config/paths";
import { FriendLinkRow } from "./FriendLinkRow";

export function SiteSettingsManager({ initialSettings }: { initialSettings: SiteSettings }) {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  const [friendUrl, setFriendUrl] = useState("");
  const [friendName, setFriendName] = useState("");
  const [addingFriend, setAddingFriend] = useState(false);
  const [friendError, setFriendError] = useState<string | null>(null);
  const [deletingFriendId, setDeletingFriendId] = useState<string | null>(null);

  async function handleAddFriendLink(e: React.FormEvent) {
    e.preventDefault();
    if (!friendUrl.trim()) return;
    setAddingFriend(true);
    setFriendError(null);
    const res = await fetch("/api/admin/friend-links", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: friendUrl, name: friendName }),
    });
    setAddingFriend(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setFriendError(body?.error ?? "추가에 실패했어요.");
      return;
    }
    const { link, warning } = (await res.json()) as { link: FriendLink; warning?: string };
    if (warning) setFriendError(warning);
    setSettings((prev) => ({ ...prev, friendLinks: [...(prev.friendLinks ?? []), link] }));
    setFriendUrl("");
    setFriendName("");
  }

  async function handleDeleteFriendLink(id: string) {
    setDeletingFriendId(id);
    setFriendError(null);
    const res = await fetch(`/api/admin/friend-links?id=${id}`, { method: "DELETE" });
    setDeletingFriendId(null);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setFriendError(body?.error ?? "삭제에 실패했어요.");
      return;
    }
    setSettings((prev) => ({ ...prev, friendLinks: (prev.friendLinks ?? []).filter((l) => l.id !== id) }));
  }

  async function handleFaviconChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingFavicon(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploadingFavicon(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "파비콘 업로드에 실패했어요.");
      return;
    }
    const asset = (await res.json()) as { pathname: string };
    setSettings((prev) => ({ ...prev, faviconPath: asset.pathname }));
    setDirty(true);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/site-settings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        siteTitle: settings.siteTitle ?? "",
        faviconPath: settings.faviconPath ?? null,
        navMusic: settings.navMusic ?? null,
        navAsciiArt: settings.navAsciiArt ?? null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "저장에 실패했어요.");
      return;
    }
    setDirty(false);
  }

  return (
    <ToolRoot className="flex h-screen flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--tool-hairline)] px-4">
        <span className="text-sm font-medium">사이트 설정</span>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex h-10 items-center rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] px-3.5 text-sm font-medium"
          >
            나가기
          </Link>
          <Button
            onClick={handleSave}
            disabled={saving || !dirty}
            variant="primary"
            size="lg"
          >
            {saving ? "저장 중..." : "저장"}
          </Button>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col gap-6 overflow-y-auto p-6">
        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3 text-xs leading-relaxed text-[var(--tool-ink-muted)]">
          여기 설정은 홈·페어·글 어디서나 똑같이 적용돼요(사이트 전체에서 하나뿐인 설정).
        </div>

        <Field>
          사이트 이름
          <TextInput
            value={settings.siteTitle ?? ""}
            onChange={(e) => {
              setSettings((prev) => ({ ...prev, siteTitle: e.target.value }));
              setDirty(true);
            }}
            placeholder="페어 아카이브"
            className="bg-[var(--tool-surface-1)]"
          />
          <span className="text-xs text-[var(--tool-ink-subtle)]">헤더의 이름을 더블클릭해도 바로 고칠 수 있어요.</span>
        </Field>

        <Field as="div">
          파비콘(브라우저 탭 아이콘)
          <div className="flex items-center gap-3">
            {settings.faviconPath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fileUrl(settings.faviconPath)}
                alt=""
                className="h-9 w-9 rounded border border-[var(--tool-hairline)] object-contain"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded border border-dashed border-[var(--tool-hairline)] text-[10px] text-[var(--tool-ink-subtle)]">
                기본
              </div>
            )}
            <Button
              onClick={() => faviconInputRef.current?.click()}
              disabled={uploadingFavicon}
              size="md"
            >
              {uploadingFavicon ? "올리는 중…" : "이미지 올리기"}
            </Button>
            {settings.faviconPath && (
              <button
                type="button"
                onClick={() => {
                  setSettings((prev) => ({ ...prev, faviconPath: undefined }));
                  setDirty(true);
                }}
                className="text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
              >
                기본값으로
              </button>
            )}
          </div>
          <input ref={faviconInputRef} type="file" accept="image/*" hidden onChange={handleFaviconChange} />
        </Field>

        <div className="h-px bg-[var(--tool-hairline)]" />

        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
            네비게이션 &ldquo;친구&rdquo; 메뉴 링크
          </span>
          <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
            주소를 넣으면 그 페이지의 미리보기 이미지·제목을 한 번만 가져와 저장해요. 못 가져왔거나 바꾸고 싶으면
            &ldquo;수정&rdquo;에서 이름과 이미지 주소를 넣을 수 있어요. 바로 추가·수정·삭제돼요(따로 저장 버튼을 안
            눌러도 돼요).
          </p>
          {friendError && <p className="text-xs text-red-400">{friendError}</p>}
          <form onSubmit={handleAddFriendLink} className="flex flex-col gap-2">
            <TextInput
              value={friendUrl}
              onChange={(e) => setFriendUrl(e.target.value)}
              placeholder="https://..."
              className="bg-[var(--tool-surface-1)]"
            />
            <div className="flex gap-2">
              <TextInput
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                placeholder="이름(선택, 비우면 가져온 제목을 써요)"
                className="flex-grow bg-[var(--tool-surface-1)]"
              />
              <Button
                type="submit"
                disabled={addingFriend || !friendUrl.trim()}
                variant="primary"
                size="md"
                className="shrink-0 px-3.5"
              >
                {addingFriend ? "가져오는 중…" : "추가"}
              </Button>
            </div>
          </form>
          <div className="flex flex-col gap-2">
            {(settings.friendLinks ?? []).length === 0 && (
              <p className="text-xs text-[var(--tool-ink-subtle)]">아직 추가한 링크가 없어요.</p>
            )}
            {(settings.friendLinks ?? []).map((link) => (
              <FriendLinkRow
                key={link.id}
                link={link}
                deleting={deletingFriendId === link.id}
                onDelete={() => handleDeleteFriendLink(link.id)}
                onUpdated={(updated) =>
                  setSettings((prev) => ({
                    ...prev,
                    friendLinks: (prev.friendLinks ?? []).map((l) => (l.id === updated.id ? updated : l)),
                  }))
                }
              />
            ))}
          </div>
        </div>

        <div className="h-px bg-[var(--tool-hairline)]" />

        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
            네비게이션 뮤직 플레이어
          </span>
          <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
            네비게이션 오른쪽 ♪ 버튼을 누르면 아래에서 고른 디자인의 플레이어가 드롭다운으로 펼쳐져요. 곡을 하나도
            안 넣으면 네비게이션에 안 보여요. 페이지를 옮겨도 재생이 이어져요.
          </p>
          <MusicPlaylistFields
            value={settings.navMusic ?? {}}
            defaultSkin={NAV_MUSIC_DEFAULT_SKIN}
            placeLabel="드롭다운"
            onChange={(patch) => {
              setSettings((prev) => ({ ...prev, navMusic: { ...prev.navMusic, ...patch } }));
              setDirty(true);
            }}
          />
        </div>

        <div className="h-px bg-[var(--tool-hairline)]" />

        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
            네비게이션 장식용 아스키아트
          </span>
          <TextArea
            value={settings.navAsciiArt ?? ""}
            onChange={(e) => {
              setSettings((prev) => ({ ...prev, navAsciiArt: e.target.value || undefined }));
              setDirty(true);
            }}
            rows={4}
            placeholder={"비우면 안 보여요. 예)\n(=^･ω･^=)"}
            className="bg-[var(--tool-surface-1)] px-2 py-1.5 font-mono text-xs"
          />
        </div>
      </div>
    </ToolRoot>
  );
}
