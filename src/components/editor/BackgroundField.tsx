"use client";

import { useRef, useState } from "react";
import type { BackgroundMotion, BackgroundSetting } from "@/lib/layout/types";
import { DEFAULT_GRADIENT_COLORS } from "@/components/effects/PageBackground";
import { ColorField } from "./ColorField";
import { Button, ChoiceButton, Field, Range } from "@/components/tool";
import { fileUrl } from "@/config/paths";

const MOTIONS: { id: BackgroundMotion; label: string }[] = [
  { id: "off", label: "끄기" },
  { id: "slow", label: "천천히" },
  { id: "normal", label: "보통" },
];

function Slider({
  label,
  min,
  max,
  value,
  unit,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <Field inline>
      <span className="w-20 shrink-0">{label}</span>
      <Range
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-grow"
      />
      <span className="w-12 shrink-0 text-right font-mono text-xs">
        {value}
        {unit}
      </span>
    </Field>
  );
}

/**
 * 테마 편집의 "배경" 칸. value가 undefined면 위 단계(글이면 페어)·프리셋을 따른다.
 * 고치기 시작하면 지금 실제로 보이는 값(effective)에서 출발한다.
 */
export function BackgroundField({
  value,
  effective,
  canInherit,
  onChange,
  onError,
}: {
  value: BackgroundSetting | undefined;
  effective: BackgroundSetting | undefined;
  /** 글처럼 물려받을 위 단계가 있을 때만 "따름" 버튼을 보여준다. */
  canInherit: boolean;
  onChange: (next: BackgroundSetting | undefined) => void;
  onError: (message: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const shown: BackgroundSetting = value ?? effective ?? { kind: "none" };
  const set = (patch: Partial<BackgroundSetting>) => onChange({ ...shown, ...patch });

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      onError(body?.error ?? "이미지 업로드에 실패했어요.");
      return;
    }
    const asset = (await res.json()) as { pathname: string };
    set({ kind: "image", imagePath: asset.pathname });
  }

  const colors = [0, 1, 2].map((i) => shown.colors?.[i]);

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
        배경 (이미지·그라디언트)
      </span>
      <div className={`grid gap-2 ${canInherit ? "grid-cols-4" : "grid-cols-3"}`}>
        {canInherit && (
          <ChoiceButton selected={value === undefined} className="h-9" onClick={() => onChange(undefined)}>
            위 단계 따름
          </ChoiceButton>
        )}
        <ChoiceButton
          selected={canInherit ? value?.kind === "none" : shown.kind === "none"}
          className="h-9"
          onClick={() => onChange({ kind: "none" })}
        >
          없음
        </ChoiceButton>
        <ChoiceButton
          selected={(!canInherit || value !== undefined) && shown.kind === "image"}
          className="h-9"
          onClick={() => set({ kind: "image" })}
        >
          이미지
        </ChoiceButton>
        <ChoiceButton
          selected={(!canInherit || value !== undefined) && shown.kind === "gradient"}
          className="h-9"
          onClick={() => set({ kind: "gradient" })}
        >
          그라디언트
        </ChoiceButton>
      </div>
      <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">
        바탕색·질감 위를 덮고, 화면 뒤에 고정돼서 글·위젯이 그 위로 스크롤돼요.
        {canInherit && ' "위 단계 따름"이면 페어 배경을 그대로 써요.'}
      </p>

      {(value !== undefined || !canInherit) && shown.kind === "image" && (
        <div className="flex flex-col gap-3 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
          <div className="flex items-center gap-3">
            {shown.imagePath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fileUrl(shown.imagePath)}
                alt=""
                className="h-14 w-20 rounded border border-[var(--tool-hairline)] object-cover"
              />
            ) : (
              <div className="flex h-14 w-20 items-center justify-center rounded border border-dashed border-[var(--tool-hairline)] text-[10px] text-[var(--tool-ink-subtle)]">
                이미지 없음
              </div>
            )}
            <Button size="md" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? "올리는 중…" : shown.imagePath ? "다른 이미지" : "이미지 올리기"}
            </Button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "cover", label: "꽉 채우기" },
                { id: "contain", label: "전체 보이기" },
                { id: "tile", label: "바둑판" },
              ] as const
            ).map((opt) => (
              <ChoiceButton
                selected={(shown.fit ?? "cover") === opt.id}
                className="h-9"
                key={opt.id}
                onClick={() => set({ fit: opt.id })}
              >
                {opt.label}
              </ChoiceButton>
            ))}
          </div>
          <Slider label="흐림" min={0} max={30} value={shown.blur ?? 0} unit="px" onChange={(blur) => set({ blur })} />
          <Slider label="밝기" min={-80} max={80} value={shown.tone ?? 0} unit="" onChange={(tone) => set({ tone })} />
          <p className="text-xs text-[var(--tool-ink-tertiary,#62666d)]">
            밝기: 왼쪽으로 밀면 흰빛을, 오른쪽으로 밀면 검은빛을 덮어요. 글자가 잘 안 읽히면 조금 움직여 보세요.
          </p>
        </div>
      )}

      {(value !== undefined || !canInherit) && shown.kind === "gradient" && (
        <div className="flex flex-col gap-3 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
          {colors.map((c, i) => (
            <ColorField
              key={i}
              label={i === 2 ? "색 3 (선택)" : `색 ${i + 1}`}
              value={c}
              placeholder={DEFAULT_GRADIENT_COLORS[i]}
              onChange={(v) => {
                const next = [...colors];
                next[i] = v;
                // 세 번째 색은 비우면 두 색 그라디언트.
                set({ colors: next.slice(0, next[2] ? 3 : 2).map((x, j) => x ?? DEFAULT_GRADIENT_COLORS[j]) });
              }}
            />
          ))}
          <Slider
            label="방향"
            min={0}
            max={360}
            value={shown.angle ?? 135}
            unit="°"
            onChange={(angle) => set({ angle })}
          />
        </div>
      )}

      {(value !== undefined || !canInherit) && (shown.kind === "image" || shown.kind === "gradient") && (
        <Field as="div">
          움직임
          <div className="grid grid-cols-3 gap-1.5">
            {MOTIONS.map((m) => (
              <ChoiceButton
                selected={(shown.motion ?? "off") === m.id}
                className="h-9"
                key={m.id}
                onClick={() => set({ motion: m.id })}
              >
                {m.label}
              </ChoiceButton>
            ))}
          </div>
          <span className="text-xs text-[var(--tool-ink-tertiary,#62666d)]">
            이미지는 아주 천천히 확대·이동하고, 그라디언트는 색이 흘러요. 기기에서 &ldquo;동작 줄이기&rdquo;를 켠
            방문자에겐 멈춰 보여요.
          </span>
        </Field>
      )}
    </div>
  );
}
