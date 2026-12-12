"use client";

import { useMemo, useRef, useState } from "react";
import { WIDGET_CATALOG } from "@/lib/widgets/catalog";
import { buildSkinGuide } from "@/lib/skin/ai-guide";
import { SKIN_CSS_MAX_LENGTH } from "@/lib/skin/sanitize";
import { Button, TextArea, TextInput } from "@/components/tool";

/** 클립보드 복사. 막힌 브라우저면 false. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * 테마 편집의 "커스텀 CSS(스킨 코드)" 칸. 테마 칸으로 못 하는 꾸미기를 직접 쓴 CSS로 입힌다.
 * AI에게 줄 지침을 복사하고, 받은 코드를 붙여넣으면 오른쪽 "실제 페이지" 미리보기에 바로 보인다.
 */
export function CustomCssField({
  value,
  onChange,
  onError,
  pageLabel,
  inheritsFrom,
  onShowRealPreview,
}: {
  value: string | undefined;
  onChange: (css: string | undefined) => void;
  onError: (message: string | null) => void;
  /** 지금 고치는 테마가 어느 페이지 것인지(AI 지침에 들어간다). */
  pageLabel: string;
  /** 글 테마: 페어 테마의 CSS도 함께 입혀진다는 안내에 쓸 이름. */
  inheritsFrom?: string;
  /** 코드를 붙여넣으면 미리보기를 "실제 페이지"로 바꿔 보여준다. */
  onShowRealPreview: () => void;
}) {
  const css = value ?? "";
  const [notice, setNotice] = useState<string | null>(null);
  const [guideFallback, setGuideFallback] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const tooLong = css.length > SKIN_CSS_MAX_LENGTH;

  const widgets = useMemo(
    () => Object.entries(WIDGET_CATALOG).map(([type, def]) => [type, def.label] as [string, string]),
    [],
  );

  async function handleCopyGuide() {
    const guide = buildSkinGuide({ currentCss: css, widgets, pageLabel });
    if (await copyText(guide)) {
      setGuideFallback(null);
      setNotice("AI 지침을 복사했어요. AI에게 붙여넣고 맨 아래에 원하는 분위기를 적어 주세요.");
    } else {
      // 복사가 막힌 브라우저: 지침을 펼쳐서 직접 복사하게 한다.
      setGuideFallback(guide);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    onError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      onError(body?.error ?? "이미지를 올리지 못했어요.");
      return;
    }
    const { url } = (await res.json()) as { url: string };
    const snippet = `url("${url}")`;
    setUploadedUrl(snippet);
    setNotice(
      (await copyText(snippet))
        ? "이미지 주소를 복사했어요. CSS나 AI에게 붙여넣어 쓰세요."
        : "이미지를 올렸어요. 아래 주소를 복사해 쓰세요.",
    );
  }

  /** Tab을 누르면 칸을 벗어나지 않고 공백 두 칸을 넣는다. */
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    const { selectionStart, selectionEnd } = el;
    onChange(`${css.slice(0, selectionStart)}  ${css.slice(selectionEnd)}`);
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = selectionStart + 2;
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
        커스텀 CSS (스킨 코드)
      </span>
      <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
        위 칸으로 못 하는 꾸미기를 CSS로 직접 입혀요. <b className="text-[var(--tool-ink-muted)]">AI 지침 복사</b> →
        AI에게 붙여넣고 원하는 분위기를 적기 → 받은 코드를 아래에 붙여넣기. 오른쪽 &ldquo;실제 페이지&rdquo; 미리보기에
        바로 보여요.
        {inheritsFrom && ` ${inheritsFrom}의 CSS도 함께 입혀지고, 여기 쓴 건 그 뒤에 덧붙어요.`}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button size="md" onClick={handleCopyGuide}>
          AI 지침 복사
        </Button>
        <Button size="md" onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? "올리는 중…" : "이미지 올리고 주소 복사"}
        </Button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
      </div>

      {uploadedUrl && (
        <TextInput
          size="sm"
          readOnly
          value={uploadedUrl}
          onFocus={(e) => e.currentTarget.select()}
          className="font-mono text-xs"
        />
      )}

      {guideFallback && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">
            이 브라우저는 자동 복사가 막혀 있어요. 아래 글을 전부 선택해서 복사해 주세요.
          </span>
          <TextArea
            readOnly
            value={guideFallback}
            onFocus={(e) => e.currentTarget.select()}
            className="h-32 p-2 font-mono text-[11px]"
          />
        </div>
      )}

      <TextArea
        value={css}
        onChange={(e) => onChange(e.target.value || undefined)}
        onKeyDown={handleKeyDown}
        onPaste={onShowRealPreview}
        spellCheck={false}
        rows={12}
        placeholder={".pa-page {\n  --pa-bg: #f6efe3 !important;\n}"}
        className="resize-y p-3 font-mono text-[12px] leading-relaxed"
      />

      <div className="flex items-start justify-between gap-3 text-[11px] leading-relaxed text-[var(--tool-ink-subtle)]">
        <span>
          편집 화면에는 CSS가 안 입혀져서 화면이 망가져도 여기서 언제든 고칠 수 있어요. 주소 끝에{" "}
          <code className="text-[var(--tool-ink-muted)]">?noskin</code>을 붙이면 CSS 없이 볼 수 있어요.
        </span>
        <span className={`shrink-0 font-mono ${tooLong ? "text-red-400" : ""}`}>
          {css.length.toLocaleString()} / {SKIN_CSS_MAX_LENGTH.toLocaleString()}
        </span>
      </div>
      {notice && <p className="m-0 text-xs text-[var(--tool-ink-muted)]">{notice}</p>}
    </div>
  );
}
