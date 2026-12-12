"use client";

import { useState } from "react";
import type { LayoutItem, SlotFit } from "@/lib/layout/types";
import {
  SIDEBAR_SLOT,
  SLOT_HEIGHT_MAX,
  SLOT_HEIGHT_MIN,
  SLOT_WIDTH_MAX,
  SLOT_WIDTH_MIN,
} from "@/lib/layout/page-layout";
import { isGroupSlot } from "@/lib/layout/constellation";
import type { SlotOption } from "./use-slot-editing";
import { Button, Range, Segmented, Select } from "@/components/tool";

/**
 * 오른쪽 패널의 "칸" 설정(선택한 아이템, docs/features/page-types.md). 자유 배치 위젯은 칸을 골라 넣고,
 * 칸에 든 위젯은 다른 칸으로 옮기거나 꺼내고, 칸 맞춤(꽉 채우기·원래 크기와 정렬)과 크기를 고친다.
 * 찬 칸을 고르면 원래 위젯과 자리를 바꾼다. 별자리 그룹은 그룹 설정이 정렬을 정해서 맞춤 칸이 없다.
 * 켜진 칸이 없으면 아무것도 안 보인다.
 */
export function SlotControls({
  item,
  slotLabel,
  options,
  onInsert,
  onTakeOut,
  onHeight,
  onWidth,
  onFit,
}: {
  item: LayoutItem;
  /** 지금 들어 있는 칸 이름(켜진 칸일 때만). 비면 자유 배치. */
  slotLabel: string | null;
  options: SlotOption[];
  onInsert: (slotId: string) => void;
  onTakeOut: () => void;
  onHeight: (h: number) => void;
  onWidth: (w: number) => void;
  onFit: (fit: SlotFit) => void;
}) {
  // 지금 든 칸은 뺀다.
  const choices = options.filter((o) => o.id !== item.slot);
  const [picked, setPicked] = useState<string>("");
  const target = choices.find((o) => o.id === picked) ?? choices.find((o) => !o.occupied) ?? choices[0];
  if (options.length === 0) return null;

  if (slotLabel) {
    const group = isGroupSlot(item.slot);
    const fit: SlotFit = item.slotFit ?? { mode: "fill" };
    const natural = !group && fit.mode === "natural";
    // 꽉 채우기에서 지면 칸은 줄마다 높이가 맞춰져서, 위젯 높이는 "최소 높이"로 쓰인다.
    const minOnly = !natural && item.slot !== SIDEBAR_SLOT && !group;
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--tool-ink-subtle)]">{slotLabel}에 들어 있어요</span>
          <Button onClick={onTakeOut}>
            자유 배치로 꺼내기
          </Button>
        </div>
        {choices.length > 0 && (
          <SlotPicker choices={choices} target={target} onPick={setPicked} onGo={onInsert} verb="옮기기" />
        )}
        {!group && (
          <div className="flex flex-col gap-1.5">
            <LabeledChoices
              label="칸 맞춤"
              value={fit.mode}
              options={[
                ["fill", "꽉 채우기"],
                ["natural", "원래 크기"],
              ]}
              onChange={(mode) => onFit({ ...fit, mode })}
            />
            {natural && (
              <>
                <LabeledChoices
                  label="가로"
                  value={fit.x ?? "center"}
                  options={[
                    ["start", "왼쪽"],
                    ["center", "가운데"],
                    ["end", "오른쪽"],
                  ]}
                  onChange={(x) => onFit({ ...fit, x })}
                />
                {item.slot !== SIDEBAR_SLOT && (
                  <LabeledChoices
                    label="세로"
                    value={fit.y ?? "center"}
                    options={[
                      ["start", "위"],
                      ["center", "가운데"],
                      ["end", "아래"],
                    ]}
                    onChange={(y) => onFit({ ...fit, y })}
                  />
                )}
                <label className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
                  폭
                  <Range
                    min={SLOT_WIDTH_MIN}
                    max={SLOT_WIDTH_MAX}
                    step={10}
                    value={Math.min(SLOT_WIDTH_MAX, Math.round(item.size.w))}
                    onChange={(e) => onWidth(Number(e.target.value))}
                    className="flex-grow"
                  />
                  <span className="w-12 shrink-0 text-right font-mono">{Math.round(item.size.w)}px</span>
                </label>
                <span className="text-[11px] text-[var(--tool-ink-subtle)]">칸보다 크면 칸에 맞춰 줄어들어요.</span>
              </>
            )}
          </div>
        )}
        <label className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
          {minOnly ? "최소 높이" : "높이"}
          <Range
            min={SLOT_HEIGHT_MIN}
            max={SLOT_HEIGHT_MAX}
            step={10}
            value={Math.round(item.size.h)}
            onChange={(e) => onHeight(Number(e.target.value))}
            className="flex-grow"
          />
          <span className="w-12 shrink-0 text-right font-mono">{Math.round(item.size.h)}px</span>
        </label>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
      <span className="text-xs text-[var(--tool-ink-subtle)]">자유 배치 — 칸에 넣으면 칸 폭에 맞춰져요</span>
      {choices.length > 0 && (
        <SlotPicker choices={choices} target={target} onPick={setPicked} onGo={onInsert} verb="칸에 넣기" />
      )}
      <span className="text-[11px] text-[var(--tool-ink-subtle)]">
        캔버스에서 위젯 위 ⠿ 손잡이를 끌어 칸에 놓아도 돼요
      </span>
    </div>
  );
}

function SlotPicker({
  choices,
  target,
  onPick,
  onGo,
  verb,
}: {
  choices: SlotOption[];
  target: SlotOption | undefined;
  onPick: (id: string) => void;
  onGo: (id: string) => void;
  verb: string;
}) {
  return (
    <div className="flex gap-2">
      <Select
        size="sm"
        value={target?.id ?? ""}
        onChange={(e) => onPick(e.target.value)}
        className="min-w-0 flex-grow text-xs"
      >
        {choices.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
            {o.occupied ? " (자리 바꾸기)" : ""}
          </option>
        ))}
      </Select>
      <Button onClick={() => target && onGo(target.id)}>
        {verb}
      </Button>
    </div>
  );
}

function LabeledChoices<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
      <span className="w-12 shrink-0">{label}</span>
      <Segmented
        options={options.map(([id, label]) => ({ id, label }))}
        value={value}
        onChange={onChange}
        size="xs"
        className="flex-grow gap-1"
        buttonClassName="h-7 px-1 text-[11px]"
      />
    </div>
  );
}
