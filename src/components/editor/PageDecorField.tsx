"use client";

import { useRef, useState } from "react";
import type {
  DecorCursor,
  DecorEnter,
  DecorFrame,
  DecorIntro,
  DecorNav,
  DecorOverlay,
  DecorScrollbar,
  PageDecor,
} from "@/lib/layout/types";
import { Range, TextInput } from "@/components/tool";
import { fileUrl } from "@/config/paths";

const CURSOR_OPTIONS: { id: DecorCursor; label: string }[] = [
  { id: "default", label: "기본" },
  { id: "arrow", label: "색 화살표" },
  { id: "heart", label: "하트" },
  { id: "star", label: "별" },
  { id: "sparkle", label: "반짝" },
  { id: "dot", label: "동그라미" },
  { id: "image", label: "내 이미지" },
];
const FRAME_OPTIONS: { id: DecorFrame; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "border", label: "액자" },
  { id: "double", label: "이중선" },
  { id: "stitch", label: "바느질" },
  { id: "rings", label: "다이어리 링" },
  { id: "tape", label: "모서리 테이프" },
];
const OVERLAY_OPTIONS: { id: DecorOverlay; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "paper", label: "종이 질감" },
  { id: "grain", label: "필름 그레인" },
  { id: "vignette", label: "가장자리 어둡게" },
  { id: "scanline", label: "옛날 화면 줄" },
  { id: "image", label: "내 이미지" },
];
const NAV_OPTIONS: { id: DecorNav; label: string }[] = [
  { id: "glass", label: "유리(기본)" },
  { id: "pill", label: "떠 있는 알약" },
  { id: "solid", label: "단색" },
  { id: "clear", label: "투명" },
];
const ENTER_OPTIONS: { id: DecorEnter; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "fade", label: "서서히" },
  { id: "rise", label: "떠오르기" },
  { id: "zoom", label: "살짝 확대" },
  { id: "blur", label: "흐림 → 선명" },
];
const INTRO_OPTIONS: { id: DecorIntro; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "fade", label: "서서히 걷힘" },
  { id: "curtain", label: "커튼" },
  { id: "shutter", label: "셔터(위로)" },
];
const SCROLLBAR_OPTIONS: { id: DecorScrollbar; label: string }[] = [
  { id: "default", label: "기본" },
  { id: "accent", label: "포인트 색" },
  { id: "thin", label: "얇은 포인트 색" },
];

function Chips<T extends string>({
  options,
  value,
  onPick,
  columns = 3,
}: {
  options: { id: T; label: string }[];
  value: T;
  onPick: (id: T) => void;
  columns?: number;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onPick(opt.id)}
          className={`h-9 rounded-lg border px-1 text-xs ${
            value === opt.id
              ? "border-[var(--tool-primary)] text-[var(--tool-ink)]"
              : "border-[var(--tool-hairline)] text-[var(--tool-ink-subtle)]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm text-[var(--tool-ink-muted)]">
        {title}
        {hint && <span className="ml-1.5 text-xs text-[var(--tool-ink-subtle)]">{hint}</span>}
      </span>
      {children}
    </div>
  );
}

/**
 * 테마 편집의 "페이지 전체 장식" 칸 — 커서·화면 틀·덮개 질감·메뉴바 모양·등장 효과·첫 방문 인트로·스크롤 막대.
 * 고른 값은 이 단계 테마의 decor에 들어간다. 칩은 실제로 보이는 값(글이면 페어에서 물려받은 값 포함)을 표시한다.
 */
export function PageDecorField({
  value,
  effective,
  onChange,
  onError,
}: {
  /** 이 단계가 직접 고른 값. */
  value: PageDecor | undefined;
  /** 물려받은 값까지 합친 실제 값. */
  effective: PageDecor | undefined;
  onChange: (decor: PageDecor) => void;
  onError: (message: string | null) => void;
}) {
  const own = value ?? {};
  const eff = effective ?? {};
  const [uploading, setUploading] = useState<"cursor" | "overlay" | null>(null);
  const cursorInputRef = useRef<HTMLInputElement>(null);
  const overlayInputRef = useRef<HTMLInputElement>(null);

  function set(patch: Partial<PageDecor>) {
    onChange({ ...own, ...patch });
  }

  function openPicker(target: "cursor" | "overlay") {
    if (target === "cursor") cursorInputRef.current?.click();
    else overlayInputRef.current?.click();
  }

  async function upload(target: "cursor" | "overlay", e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(target);
    onError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploading(null);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      onError(body?.error ?? "이미지 업로드에 실패했어요.");
      return;
    }
    const { pathname } = (await res.json()) as { pathname: string };
    set(
      target === "cursor"
        ? { cursor: "image", cursorImagePath: pathname }
        : { overlay: "image", overlayImagePath: pathname },
    );
  }

  const uploadButton = (target: "cursor" | "overlay", path: string | undefined) => (
    <div className="flex items-center gap-3">
      {path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fileUrl(path)}
          alt=""
          className="h-10 w-10 rounded border border-[var(--tool-hairline)] object-contain"
        />
      ) : null}
      <button
        type="button"
        onClick={() => openPicker(target)}
        disabled={uploading !== null}
        className="h-9 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] px-3 text-sm text-[var(--tool-ink)]"
      >
        {uploading === target ? "올리는 중…" : path ? "이미지 바꾸기" : "이미지 올리기"}
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">페이지 전체 장식</span>
        <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
          고르면 오른쪽 &ldquo;실제 페이지&rdquo; 미리보기에 바로 보여요. 움직이는 효과는 기기에서 &ldquo;동작
          줄이기&rdquo;를 켠 방문자에게는 꺼져요.
        </p>
      </div>

      <Group title="마우스 커서" hint="포인트 색으로 칠해져요">
        <Chips
          options={CURSOR_OPTIONS}
          value={eff.cursor ?? "default"}
          onPick={(cursor) =>
            cursor === "image" && !eff.cursorImagePath ? cursorInputRef.current?.click() : set({ cursor })
          }
          columns={4}
        />
        {eff.cursor === "image" && uploadButton("cursor", eff.cursorImagePath)}
        {eff.cursor === "image" && (
          <span className="text-[11px] text-[var(--tool-ink-subtle)]">
            32px 정도의 작은 PNG가 좋아요(너무 크면 안 보여요).
          </span>
        )}
        <input
          ref={cursorInputRef}
          type="file"
          accept="image/png,image/gif,image/webp,image/svg+xml"
          hidden
          onChange={(e) => upload("cursor", e)}
        />
      </Group>

      <Group title="화면 틀">
        <Chips options={FRAME_OPTIONS} value={eff.frame ?? "none"} onPick={(frame) => set({ frame })} />
      </Group>

      <Group title="덮개 질감" hint="화면 전체를 살짝 덮어요">
        <Chips
          options={OVERLAY_OPTIONS}
          value={eff.overlay ?? "none"}
          onPick={(overlay) =>
            overlay === "image" && !eff.overlayImagePath ? overlayInputRef.current?.click() : set({ overlay })
          }
        />
        {eff.overlay === "image" && uploadButton("overlay", eff.overlayImagePath)}
        <input ref={overlayInputRef} type="file" accept="image/*" hidden onChange={(e) => upload("overlay", e)} />
        {eff.overlay && eff.overlay !== "none" && (
          <label className="flex items-center gap-3 text-xs text-[var(--tool-ink-muted)]">
            진하기
            <Range
              min={5}
              max={100}
              value={eff.overlayStrength ?? 50}
              onChange={(e) => set({ overlayStrength: Number(e.target.value) })}
              className="flex-grow"
            />
            <span className="w-8 shrink-0 text-right font-mono">{eff.overlayStrength ?? 50}</span>
          </label>
        )}
      </Group>

      <Group title="메뉴바 모양">
        <Chips options={NAV_OPTIONS} value={eff.nav ?? "glass"} onPick={(nav) => set({ nav })} columns={4} />
      </Group>

      <Group title="페이지 등장 효과" hint="페이지가 열릴 때">
        <Chips options={ENTER_OPTIONS} value={eff.enter ?? "none"} onPick={(enter) => set({ enter })} />
      </Group>

      <Group title="첫 방문 인트로" hint="방문할 때 한 번, 누르면 넘어가요">
        <Chips options={INTRO_OPTIONS} value={eff.intro ?? "none"} onPick={(intro) => set({ intro })} columns={4} />
        {eff.intro && eff.intro !== "none" && (
          <TextInput
            value={own.introText ?? ""}
            onChange={(e) => set({ introText: e.target.value || undefined })}
            placeholder={eff.introText || "비우면 사이트 이름"}
            maxLength={60}
          />
        )}
      </Group>

      <Group title="스크롤 막대">
        <Chips
          options={SCROLLBAR_OPTIONS}
          value={eff.scrollbar ?? "default"}
          onPick={(scrollbar) => set({ scrollbar })}
        />
      </Group>
    </div>
  );
}
