"use client";

import type { StoredBlock } from "@/lib/notion/types";
import type { BlockSetting } from "@/lib/layout/types";
import { groupBlocks } from "@/lib/render/group-blocks";
import {
  BlockSettingControls,
  calloutPreview,
  editableBlockOf,
  type EditableBlockKind,
  type SpeakerNames,
} from "./BlockSettingControls";

interface BlockTabProps {
  blocks: StoredBlock[];
  blockSettings: Record<string, BlockSetting>;
  onChange: (blockId: string, patch: BlockSetting) => void;
  /** 이 글 페어의 두 캐릭터 이름. 말풍선 "누구" 버튼과 이름 빠른 입력에 쓴다(페어가 없으면 비어 있음). */
  speakerNames?: SpeakerNames;
}

const SECTIONS: { kind: EditableBlockKind; title: string; empty: string }[] = [
  { kind: "images", title: "이미지 그룹", empty: "이 글엔 이미지 그룹이 없어요." },
  { kind: "html", title: "HTML 블록", empty: "이 글엔 HTML 블록이 없어요." },
  { kind: "quote", title: "인용", empty: "이 글엔 인용 블록이 없어요." },
  { kind: "callout", title: "콜아웃", empty: "이 글엔 콜아웃 블록이 없어요." },
];

/** 블록 설정을 한눈에 모아 보는 패널. 본문 블록 옆 드롭다운과 같은 설정 칸을 쓴다. */
export function PostBlockTab({ blocks, blockSettings, onChange, speakerNames = {} }: BlockTabProps) {
  const editable = groupBlocks(blocks).flatMap((group) => {
    const target = editableBlockOf(group);
    return target ? [{ ...target, group }] : [];
  });

  return (
    <div className="flex flex-col gap-6 p-4">
      <p className="text-xs leading-relaxed text-[var(--tool-ink-subtle)]">
        미리보기에서 블록 위에 마우스를 올리면 나오는 버튼으로도 바로 바꿀 수 있어요.
      </p>
      {SECTIONS.map((section, i) => {
        const targets = editable.filter((t) => t.kind === section.kind);
        return (
          <div key={section.kind} className="flex flex-col gap-3">
            {i > 0 && <div className="mb-3 h-px bg-[var(--tool-hairline)]" />}
            <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">{section.title}</span>
            {targets.length === 0 ? (
              <p className="text-sm text-[var(--tool-ink-subtle)]">{section.empty}</p>
            ) : (
              targets.map(({ id, kind, group }) => (
                <div
                  key={id}
                  className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3"
                >
                  <span className="min-w-0 truncate text-xs text-[var(--tool-ink-muted)]" title={id}>
                    {group.kind === "images"
                      ? `이미지 ${group.items.length}장`
                      : kind === "callout" && group.kind === "single"
                        ? `“${calloutPreview(group.block)}”`
                        : `블록 ${id.slice(0, 8)}`}
                  </span>
                  <BlockSettingControls
                    kind={kind}
                    setting={blockSettings[id]}
                    onChange={(next) => onChange(id, next)}
                    speakerNames={speakerNames}
                  />
                </div>
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}
