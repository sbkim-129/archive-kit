"use client";

import { useRef, useState } from "react";
import { normalizeLinkUrl } from "../shared";
import { entryImageSrc } from "../image-display";
import type { ImagePosition, ImageDisplayConfig, WidgetImageConfig, ImageEntryLike } from "../image-display";
import { Button, CheckField, Field, Select, TextInput } from "@/components/tool";
import { fileUrl } from "@/config/paths";

/**
 * 페어·글에 딸린 커버가 없는 순수 꾸미기 위젯에서, 이미지를 직접 올려서 붙일 수 있게 하는
 * 공용 필드. 올리면 ImageDisplayFields(맞춤 방식·비율)도 같이 보여준다.
 */
export function WidgetImageField({
  value,
  onChange,
  label = "이미지",
}: {
  value: WidgetImageConfig;
  onChange: (patch: Partial<WidgetImageConfig>) => void;
  label?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploading(false);

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "업로드에 실패했어요.");
      return;
    }
    const asset = (await res.json()) as { pathname: string };
    onChange({ imagePath: asset.pathname, imageUrl: undefined, imageHidden: false });
  }

  function handleUrlSubmit() {
    const url = normalizeLinkUrl(urlDraft);
    if (!url) return;
    onChange({ imageUrl: url, imagePath: undefined, imageHidden: false });
    setUrlDraft("");
    setShowUrlInput(false);
  }

  const hasImage = Boolean(value.imagePath || value.imageUrl);
  const thumbSrc = value.imagePath ? fileUrl(value.imagePath) : value.imageUrl;

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm text-[var(--tool-ink-muted)]">{label}</span>
      {error && <p className="text-xs text-red-400">{error}</p>}
      {hasImage ? (
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbSrc}
            alt=""
            className="h-14 w-14 rounded-md border border-[var(--tool-hairline)] object-cover"
          />
          <Button
            onClick={() => onChange({ imagePath: undefined, imageUrl: undefined })}
            size="md"
            className="hover:!text-red-400"
          >
            지우기
          </Button>
        </div>
      ) : showUrlInput ? (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <TextInput
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleUrlSubmit();
                }
              }}
              placeholder="https://..."
              className="flex-1"
            />
            <Button onClick={handleUrlSubmit} size="md">
              적용
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setShowUrlInput(false)}
            className="self-start text-xs text-[var(--tool-ink-subtle)] underline"
          >
            취소하고 파일 올리기로
          </button>
          <p className="text-xs text-[var(--tool-ink-subtle)]">
            링크로 추가한 이미지는 이 사이트를 거치지 않고 그 주소에서 바로 불러와요. 비공개 글의 공개 범위 보호를 받지
            않으니, 남에게 보이면 안 되는 사진에는 쓰지 마세요.
          </p>
        </div>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="h-10 flex-1 rounded-lg border border-dashed border-[var(--tool-hairline-strong,#34343a)] text-sm text-[var(--tool-ink-subtle)]"
          >
            {uploading ? "올리는 중…" : "+ 이미지 올리기"}
          </button>
          <Button onClick={() => setShowUrlInput(true)} size="lg" className="px-3">
            링크로 추가
          </Button>
        </div>
      )}
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
      {hasImage && (
        <ImageDisplayFields value={value} onChange={onChange} hiddenLabel="이미지 숨기기" defaultHidden={false} />
      )}
    </div>
  );
}

const FIT_OPTIONS: { id: NonNullable<ImageDisplayConfig["imageFit"]>; label: string }[] = [
  { id: "cover", label: "꽉 채우기" },
  { id: "contain", label: "전체 보이기" },
];

const ASPECT_OPTIONS: { id: NonNullable<ImageDisplayConfig["imageAspect"]>; label: string }[] = [
  { id: "auto", label: "자동" },
  { id: "square", label: "정사각형" },
  { id: "wide", label: "가로로 넓게" },
  { id: "tall", label: "세로로 길게" },
];

const FILTER_OPTIONS: { id: NonNullable<ImageDisplayConfig["imageFilter"]>; label: string }[] = [
  { id: "none", label: "원본 그대로" },
  { id: "grayscale", label: "흑백" },
  { id: "sepia", label: "세피아" },
  { id: "soft", label: "은은하게" },
  { id: "vintage", label: "빈티지" },
];

const FRAME_OPTIONS: { id: NonNullable<ImageDisplayConfig["imageFrame"]>; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "polaroid", label: "즉석사진 테두리" },
];

const POSITION_GRID: ImagePosition[][] = [
  ["top-left", "top", "top-right"],
  ["left", "center", "right"],
  ["bottom-left", "bottom", "bottom-right"],
];

/** cover로 잘릴 때 남길 부분을 3x3 격자로 고른다(예: 인물 사진에서 얼굴이 위쪽에 있으면 "위"를 고르면 잘리지 않음). */
function PositionPicker({
  value,
  onChange,
}: {
  value: ImagePosition;
  onChange: (position: ImagePosition) => void;
}) {
  return (
    <Field as="div">
      정렬(잘릴 때 남길 부분)
      <div className="grid w-[84px] grid-cols-3 gap-1 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-canvas)] p-1">
        {POSITION_GRID.flat().map((pos) => (
          <button
            key={pos}
            type="button"
            title={pos}
            onClick={() => onChange(pos)}
            className={`h-6 w-6 rounded ${
              value === pos ? "bg-[var(--tool-primary)]" : "bg-[var(--tool-surface-2)] hover:bg-[var(--tool-hairline)]"
            }`}
          />
        ))}
      </div>
    </Field>
  );
}

/** 위젯 설정 폼에서 이미지 표시 방식을 고르는 공용 필드. */
export function ImageDisplayFields({
  value,
  onChange,
  hiddenLabel = "이미지 숨기기",
  defaultHidden = false,
}: {
  value: ImageDisplayConfig;
  onChange: (patch: Partial<ImageDisplayConfig>) => void;
  hiddenLabel?: string;
  /** CoverImg에 준 defaultHidden과 맞춰서, 체크박스가 실제 표시 상태와 다르게 보이지 않게 한다. */
  defaultHidden?: boolean;
}) {
  const isHidden = value.imageHidden ?? defaultHidden;
  return (
    <div className="flex flex-col gap-3">
      <CheckField
        label={hiddenLabel}
        checked={isHidden}
        onChange={(e) => onChange({ imageHidden: e.target.checked })}
      />
      {!isHidden && (
        <>
          <Field>
            맞춤 방식
            <Select
              value={value.imageFit ?? "cover"}
              onChange={(e) => onChange({ imageFit: e.target.value as ImageDisplayConfig["imageFit"] })}
            >
              {FIT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            비율
            <Select
              value={value.imageAspect ?? "auto"}
              onChange={(e) => onChange({ imageAspect: e.target.value as ImageDisplayConfig["imageAspect"] })}
            >
              {ASPECT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>
          <PositionPicker
            value={value.imagePosition ?? "center"}
            onChange={(imagePosition) => onChange({ imagePosition })}
          />
          <Field>
            색감 효과
            <Select
              value={value.imageFilter ?? "none"}
              onChange={(e) => onChange({ imageFilter: e.target.value as ImageDisplayConfig["imageFilter"] })}
            >
              {FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            테두리
            <Select
              value={value.imageFrame ?? "none"}
              onChange={(e) => onChange({ imageFrame: e.target.value as ImageDisplayConfig["imageFrame"] })}
            >
              {FRAME_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>
        </>
      )}
    </div>
  );
}

/**
 * 목록형 위젯(연표·필름스트립·즉석사진 등)의 항목 하나가 사진을 파일로 올리거나
 * 링크로 붙일 수 있게 하는 공용 필드. 폴라로이드·필름스트립·연표가 같이 쓴다.
 */
export function EntryImageField<T extends ImageEntryLike>({
  entry,
  onChange,
  size = 48,
  uploadLabel = "사진 올리기",
}: {
  entry: T;
  onChange: (patch: Partial<T>) => void;
  size?: number;
  uploadLabel?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploading(false);
    if (!res.ok) return;
    const asset = (await res.json()) as { pathname: string };
    onChange({ imagePath: asset.pathname, imageUrl: undefined } as Partial<T>);
  }

  function handleUrlSubmit() {
    const url = normalizeLinkUrl(urlDraft);
    if (!url) return;
    onChange({ imageUrl: url, imagePath: undefined } as Partial<T>);
    setUrlDraft("");
    setShowUrlInput(false);
  }

  const hasImage = Boolean(entry.imagePath || entry.imageUrl);
  const thumbSrc = entryImageSrc(entry);
  const px = `${size}px`;

  if (showUrlInput) {
    return (
      <div className="flex flex-1 gap-1.5">
        <TextInput
          value={urlDraft}
          onChange={(e) => setUrlDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleUrlSubmit();
            }
          }}
          placeholder="https://..."
          className="flex-1"
          autoFocus
        />
        <Button onClick={handleUrlSubmit} size="sm" className="h-9 shrink-0 px-2.5">
          적용
        </Button>
        <Button onClick={() => setShowUrlInput(false)} size="sm" className="h-9 shrink-0 px-2.5">
          취소
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbSrc ?? undefined}
          alt=""
          className="shrink-0 rounded-sm border border-[var(--tool-hairline)] object-cover"
          style={{ width: px, height: px }}
        />
      ) : (
        <div
          className="flex shrink-0 items-center justify-center rounded-sm border border-dashed border-[var(--tool-hairline)] text-[9px] text-[var(--tool-ink-subtle)]"
          style={{ width: px, height: px }}
        >
          없음
        </div>
      )}
      <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} size="sm" className="px-2.5">
        {uploading ? "올리는 중…" : uploadLabel}
      </Button>
      <Button onClick={() => setShowUrlInput(true)} size="sm" className="px-2.5">
        링크
      </Button>
      {hasImage && (
        <button
          type="button"
          onClick={() => onChange({ imagePath: undefined, imageUrl: undefined } as Partial<T>)}
          className="text-xs text-[var(--tool-ink-subtle)] hover:text-red-400"
        >
          지우기
        </button>
      )}
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
    </div>
  );
}
