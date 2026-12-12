"use client";

import type { StoredBlock } from "@/lib/notion/types";
import type { BlockSetting, CalloutDisplay, CalloutSpeaker, ImageGroupDisplay, QuoteDisplay } from "@/lib/layout/types";
import type { BlockGroup } from "@/lib/render/group-blocks";
import { Range, Segmented, TextInput } from "@/components/tool";

/**
 * 글 편집의 블록 설정 칸(이미지 그룹 보기 방식, HTML 높이, 인용·콜아웃 스타일).
 * 오른쪽 "블록" 패널과 본문 블록 옆 드롭다운이 같은 칸을 함께 쓴다.
 */

export type EditableBlockKind = "images" | "html" | "quote" | "callout";

/** 사람이 말풍선 이름을 고를 때 쓰는, 이 글 페어의 두 캐릭터 이름. */
export interface SpeakerNames {
  character?: string;
  user?: string;
}

/** 설정을 바꿀 수 있는 블록 묶음이면 그 종류와 설정이 저장되는 id를, 아니면 null. */
export function editableBlockOf(group: BlockGroup): { kind: EditableBlockKind; id: string } | null {
  if (group.kind === "images") return { kind: "images", id: group.items[0].id };
  if (group.kind !== "single") return null;
  const { block } = group;
  if (block.type === "quote") return { kind: "quote", id: block.id };
  if (block.type === "callout") return { kind: "callout", id: block.id };
  if (block.type === "code" && (block.content as { language?: string }).language === "html") {
    return { kind: "html", id: block.id };
  }
  return null;
}

export const IMAGE_DISPLAY_OPTIONS: { id: ImageGroupDisplay; label: string }[] = [
  { id: "stack", label: "세로 나열" },
  { id: "gallery", label: "갤러리" },
  { id: "slide", label: "슬라이드" },
];

export const QUOTE_DISPLAY_OPTIONS: { id: QuoteDisplay; label: string }[] = [
  { id: "default", label: "기본" },
  { id: "narration", label: "나레이션" },
];

export const CALLOUT_DISPLAY_OPTIONS: { id: CalloutDisplay; label: string }[] = [
  { id: "default", label: "기본" },
  { id: "bubble", label: "말풍선" },
];

function labelOf<T extends string>(options: { id: T; label: string }[], id: T): string {
  return options.find((o) => o.id === id)?.label ?? id;
}

/** 블록 옆 버튼에 적을 지금 설정 요약(예: "말풍선 · 오른쪽"). */
export function blockSettingSummary(kind: EditableBlockKind, setting: BlockSetting | undefined): string {
  switch (kind) {
    case "images":
      return labelOf(IMAGE_DISPLAY_OPTIONS, setting?.imageGroupDisplay ?? "stack");
    case "quote":
      return `인용 · ${labelOf(QUOTE_DISPLAY_OPTIONS, setting?.quoteDisplay ?? "default")}`;
    case "html":
      return `HTML · ${setting?.html?.heightDesktop ?? 480}px`;
    case "callout": {
      const display = setting?.calloutDisplay ?? "default";
      if (display !== "bubble") return "콜아웃 · 기본";
      return `말풍선 · ${setting?.calloutSpeaker === "user" ? "오른쪽" : "왼쪽"}`;
    }
  }
}

/** 콜아웃 안 글자 앞부분 — 설정 목록에서 어느 블록인지 알아보게. */
export function calloutPreview(block: StoredBlock): string {
  const content = block.content as { rich_text?: { plain_text?: string }[] };
  const text = (content.rich_text ?? [])
    .map((t) => t.plain_text ?? "")
    .join("")
    .trim();
  return text.length > 28 ? `${text.slice(0, 28)}…` : text || "(빈 콜아웃)";
}

function Choices<T extends string>({
  options,
  value,
  onPick,
}: {
  options: { id: T; label: string }[];
  value: T;
  onPick: (id: T) => void;
}) {
  return <Segmented options={options} value={value} onChange={onPick} size="sm" buttonClassName="px-2" />;
}

function HeightSlider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
      <span className="w-12 shrink-0">{label}</span>
      <Range
        min={200}
        max={1600}
        step={10}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="min-w-0 flex-grow"
      />
      <span className="w-12 shrink-0 text-right font-mono">{value}px</span>
    </label>
  );
}

/** 블록 종류에 맞는 설정 칸. onChange는 이 블록 설정 전체(기존 값 + 바뀐 값)를 받는다. */
export function BlockSettingControls({
  kind,
  setting = {},
  onChange,
  speakerNames = {},
}: {
  kind: EditableBlockKind;
  setting?: BlockSetting;
  onChange: (next: BlockSetting) => void;
  speakerNames?: SpeakerNames;
}) {
  const caption = "text-xs text-[var(--tool-ink-subtle)]";

  if (kind === "images") {
    return (
      <div className="flex flex-col gap-1">
        <span className={caption}>보기 방식</span>
        <Choices
          options={IMAGE_DISPLAY_OPTIONS}
          value={setting.imageGroupDisplay ?? "stack"}
          onPick={(imageGroupDisplay) => onChange({ ...setting, imageGroupDisplay })}
        />
      </div>
    );
  }

  if (kind === "quote") {
    return (
      <div className="flex flex-col gap-1">
        <span className={caption}>인용 스타일</span>
        <Choices
          options={QUOTE_DISPLAY_OPTIONS}
          value={setting.quoteDisplay ?? "default"}
          onPick={(quoteDisplay) => onChange({ ...setting, quoteDisplay })}
        />
      </div>
    );
  }

  if (kind === "html") {
    const html = setting.html ?? {};
    return (
      <div className="flex flex-col gap-2">
        <span className={caption}>HTML 블록 높이</span>
        <HeightSlider
          label="데스크톱"
          value={html.heightDesktop ?? 480}
          onChange={(heightDesktop) => onChange({ ...setting, html: { ...html, heightDesktop } })}
        />
        <HeightSlider
          label="모바일"
          value={html.heightMobile ?? html.heightDesktop ?? 480}
          onChange={(heightMobile) => onChange({ ...setting, html: { ...html, heightMobile } })}
        />
      </div>
    );
  }

  // 콜아웃
  const display = setting.calloutDisplay ?? "default";
  const speaker: CalloutSpeaker = setting.calloutSpeaker ?? "character";
  const speakers: { id: CalloutSpeaker; label: string }[] = [
    { id: "character", label: `${speakerNames.character || "상대 캐릭터"} · 왼쪽` },
    { id: "user", label: `${speakerNames.user || "유저 캐릭터"} · 오른쪽` },
  ];
  const quickNames = [speakerNames.character, speakerNames.user].filter((n): n is string => Boolean(n));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className={caption}>콜아웃 스타일</span>
        <Choices
          options={CALLOUT_DISPLAY_OPTIONS}
          value={display}
          onPick={(calloutDisplay) => onChange({ ...setting, calloutDisplay })}
        />
      </div>
      {display === "bubble" && (
        <>
          <div className="flex flex-col gap-1">
            <span className={caption}>누구 말풍선</span>
            <Choices
              options={speakers}
              value={speaker}
              onPick={(calloutSpeaker) => {
                // 이름이 원래 캐릭터 이름 그대로였으면 새로 고른 캐릭터 이름으로 같이 바꾼다(직접 적은 이름은 그대로).
                const previous = speakerNames[speaker];
                const swapName = previous && setting.calloutName === previous && speakerNames[calloutSpeaker];
                onChange({
                  ...setting,
                  calloutSpeaker,
                  ...(swapName ? { calloutName: speakerNames[calloutSpeaker] } : {}),
                });
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className={caption}>말풍선 위 이름 (비우면 안 보임)</span>
            <div className="flex gap-1.5">
              <TextInput
                size="sm"
                value={setting.calloutName ?? ""}
                onChange={(e) => onChange({ ...setting, calloutName: e.target.value || undefined })}
                placeholder="이름"
                className="min-w-0 flex-1"
              />
              {quickNames.map((name) => (
                <button
                  key={name}
                  type="button"
                  title={`이름을 "${name}"(으)로`}
                  onClick={() => onChange({ ...setting, calloutName: name })}
                  className="h-8 shrink-0 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-canvas)] px-2 text-xs text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
