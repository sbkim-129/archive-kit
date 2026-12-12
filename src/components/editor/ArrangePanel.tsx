"use client";

import { useState } from "react";
import type { LayoutItem } from "@/lib/layout/types";
import { MIN_ITEM_SIZE, type AlignEdge, type HorizontalEdge, type ItemArrange } from "./item-arrange";
import { codeBaseSize } from "@/components/widgets/CodeWidget";
import { Button, Checkbox, TextInput } from "@/components/tool";

/** 숫자 칸: 적는 동안은 그대로 두고, Enter를 누르거나 칸을 벗어날 때 반영한다. Esc면 원래 값으로. */
function NumberInput({
  value,
  onCommit,
  unit,
  label,
  decimals = 0,
}: {
  value: number;
  onCommit: (value: number) => void;
  unit: string;
  label: string;
  decimals?: number;
}) {
  const shown = decimals > 0 ? String(Math.round(value * 10 ** decimals) / 10 ** decimals) : String(Math.round(value));
  // 적는 중일 때만 draft를 들고 있고, 평소엔 늘 현재 값(shown)을 보여준다(다른 곳에서 크기가 바뀌어도 바로 따라감).
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const n = Number(draft.replace(",", "."));
    if (Number.isFinite(n) && n > 0 && draft.trim() !== shown) onCommit(n);
    setDraft(null);
  }

  return (
    <label className="flex min-w-0 flex-1 items-center gap-1 text-xs text-[var(--tool-ink-subtle)]">
      <TextInput
        size="sm"
        className="min-w-0 text-right font-mono"
        aria-label={label}
        inputMode="decimal"
        value={draft ?? shown}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(null);
            e.currentTarget.blur();
          }
        }}
      />
      <span className="w-5 shrink-0">{unit}</span>
    </label>
  );
}

/**
 * 선택한 항목의 크기 직접 입력 + 정렬 버튼.
 * 너비는 px 또는 캔버스 폭 대비 %로 적을 수 있다(%는 적는 순간 px로 계산해 저장).
 */
export function ArrangePanel({
  item,
  selectedCount,
  arrange,
  onResizeWidthStep,
}: {
  item: LayoutItem;
  selectedCount: number;
  arrange: ItemArrange;
  onResizeWidthStep?: (direction: 1 | -1) => void;
}) {
  // 스티커는 그림이 찌그러지지 않게 기본으로 비율을 지키고, 위젯은 너비·높이를 따로 정하는 일이 많아 기본은 끔.
  // (다른 항목을 고르면 StickerTab이 key를 바꿔서 이 값도 새로 정해진다.)
  const [lockRatioChoice, setLockRatio] = useState(item.kind === "sticker");
  // 비율 맞춤을 켠 HTML 위젯은 그림처럼 늘 비율을 지킨다(안 그러면 칸만 늘고 내용은 가운데 떠 있게 된다).
  const ratioForced = item.kind === "widget" && codeBaseSize(item.config) !== null;
  const lockRatio = lockRatioChoice || ratioForced;

  const { w, h } = item.size;
  const canvasWidth = arrange.canvasWidth;
  const percent = canvasWidth > 0 ? (w / canvasWidth) * 100 : 0;

  function setWidth(nextW: number) {
    const width = Math.max(MIN_ITEM_SIZE, nextW);
    arrange.setSize(item.id, { w: width, h: lockRatio ? (width * h) / w : h });
  }
  function setHeight(nextH: number) {
    const height = Math.max(MIN_ITEM_SIZE, nextH);
    arrange.setSize(item.id, { w: lockRatio ? (height * w) / h : w, h: height });
  }

  const pageEdges: { id: HorizontalEdge; label: string }[] = [
    { id: "left", label: "왼쪽 끝" },
    { id: "hcenter", label: "가운데" },
    { id: "right", label: "오른쪽 끝" },
  ];
  const horizontal: { id: AlignEdge; label: string }[] = [
    { id: "left", label: "왼쪽" },
    { id: "hcenter", label: "가운데" },
    { id: "right", label: "오른쪽" },
  ];
  const vertical: { id: AlignEdge; label: string }[] = [
    { id: "top", label: "위" },
    { id: "vcenter", label: "가운데" },
    { id: "bottom", label: "아래" },
  ];
  const multi = selectedCount > 1;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--tool-ink-subtle)]">크기 {multi && "(마지막으로 고른 것)"}</span>
          {onResizeWidthStep && canvasWidth > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-[var(--tool-ink-subtle)]">너비 10%</span>
              <button
                type="button"
                title="너비 10% 줄이기"
                onClick={() => onResizeWidthStep(-1)}
                className="flex h-5 w-5 items-center justify-center rounded border border-[var(--tool-hairline)] text-xs text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
              >
                −
              </button>
              <button
                type="button"
                title="너비 10% 늘리기"
                onClick={() => onResizeWidthStep(1)}
                className="flex h-5 w-5 items-center justify-center rounded border border-[var(--tool-hairline)] text-xs text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
              >
                +
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 shrink-0 text-xs text-[var(--tool-ink-subtle)]">너비</span>
          <NumberInput label="너비(px)" value={w} unit="px" onCommit={setWidth} />
          {canvasWidth > 0 && (
            <NumberInput
              label="너비(%)"
              value={percent}
              decimals={1}
              unit="%"
              onCommit={(p) => setWidth((p / 100) * canvasWidth)}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 shrink-0 text-xs text-[var(--tool-ink-subtle)]">높이</span>
          <NumberInput label="높이(px)" value={h} unit="px" onCommit={setHeight} />
          <label className="flex flex-1 cursor-pointer items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
            <Checkbox
              checked={lockRatio}
              disabled={ratioForced}
              title={ratioForced ? "HTML 비율 맞춤을 켜 두면 늘 비율을 지켜요" : undefined}
              onChange={(e) => setLockRatio(e.target.checked)}
            />
            비율 유지
          </label>
        </div>
        {canvasWidth > 0 && (
          <p className="text-[11px] leading-snug text-[var(--tool-ink-subtle)]">
            %는 지금 캔버스 폭({Math.round(canvasWidth)}px) 기준으로 계산해서 px로 넣어요.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
        <span className="text-xs text-[var(--tool-ink-subtle)]">
          페이지에 맞추기 {multi && `(${selectedCount}개를 한 묶음으로)`}
        </span>
        <div className="flex gap-1.5">
          {pageEdges.map((edge) => (
            <Button
              className="flex-1"
              key={edge.id}
              disabled={canvasWidth <= 0}
              onClick={() => arrange.alignToPage(edge.id)}
            >
              {edge.label}
            </Button>
          ))}
        </div>
        {multi ? (
          <>
            <span className="mt-1 text-xs text-[var(--tool-ink-subtle)]">서로 맞추기 ({selectedCount}개)</span>
            <div className="flex gap-1.5">
              {horizontal.map((edge) => (
                <Button className="flex-1" key={edge.id} onClick={() => arrange.alignToEachOther(edge.id)}>
                  {edge.label}
                </Button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {vertical.map((edge) => (
                <Button className="flex-1" key={edge.id} onClick={() => arrange.alignToEachOther(edge.id)}>
                  {edge.label}
                </Button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-[11px] leading-snug text-[var(--tool-ink-subtle)]">
            Shift+클릭으로 두 개 이상 고르면 서로 끝이나 가운데를 맞출 수 있어요.
          </p>
        )}
      </div>
    </div>
  );
}
