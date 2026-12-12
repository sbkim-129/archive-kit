"use client";

import type { ConstellationGroup, ConstellationSetting } from "@/lib/layout/types";
import {
  CONSTELLATION_DEFAULT,
  CONSTELLATION_SIZES,
  GROUP_COLUMNS_MAX,
  GROUP_GAP_MAX,
  GROUP_GAP_MIN,
  GROUP_ITEM_WIDTH_DEFAULT,
  GROUP_ITEM_WIDTH_MAX,
  GROUP_ITEM_WIDTH_MIN,
  groupsOf,
  newGroupPosition,
} from "@/lib/layout/constellation";
import { MAIN_TAB_ID } from "@/lib/layout/page-tabs";
import type { PageTypeSettingsProps } from "./shared";
import { Button, Checkbox, ChoiceButton, Range, TextInput } from "@/components/tool";

/** 별자리 캔버스 설정: 판 크기·배경·그룹 목록(탭마다 따로). */
export function ConstellationSettings({ pageLayout, onChange, currentTabId, currentTabLabel }: PageTypeSettingsProps) {
  const canvas = { ...CONSTELLATION_DEFAULT, ...pageLayout?.canvas };
  const groups = groupsOf(canvas, currentTabId);
  function setCanvas(patch: Partial<ConstellationSetting>) {
    onChange({ ...pageLayout, canvas: { ...pageLayout?.canvas, ...patch } });
  }
  function setGroup(id: string, patch: Partial<ConstellationGroup>) {
    setCanvas({ groups: (canvas.groups ?? []).map((g) => (g.id === id ? { ...g, ...patch } : g)) });
  }
  function addGroup() {
    const pos = newGroupPosition(canvas, currentTabId);
    const group: ConstellationGroup = {
      id: crypto.randomUUID().slice(0, 8),
      ...(currentTabId === MAIN_TAB_ID ? {} : { tab: currentTabId }),
      label: `별자리 ${groups.length + 1}`,
      ...pos,
      columns: 3,
      gap: 16,
    };
    setCanvas({ groups: [...(canvas.groups ?? []), group] });
  }
  /** 그룹을 지우면 그 안 위젯들은 자유 배치(넣기 전 자리)로 돌아간다. */
  function removeGroup(id: string) {
    setCanvas({ groups: (canvas.groups ?? []).filter((g) => g.id !== id) });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-[var(--tool-surface-1)] p-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">판 크기</span>
          {CONSTELLATION_SIZES.map((s) => (
            <ChoiceButton
              selected={canvas.size === s.id}
              pill
              key={s.id}
              onClick={() => setCanvas({ size: s.id })}
            >
              {s.label}
            </ChoiceButton>
          ))}
        </div>
        {(
          [
            ["space", "우주 배경"],
            ["stars", "별 무늬"],
            ["lines", "별자리 선"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-xs text-[var(--tool-ink-muted)]">
            <Checkbox checked={canvas[key]} onChange={(e) => setCanvas({ [key]: e.target.checked })} />
            {label}
          </label>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--tool-ink-muted)]">
            그룹{currentTabLabel ? `(${currentTabLabel} 탭)` : ""}
          </span>
          <Button pill onClick={addGroup}>
            + 그룹 추가
          </Button>
        </div>
        {groups.map((g) => (
          <div key={g.id} className="flex flex-wrap items-center gap-2">
            <TextInput
              size="sm"
              value={g.label}
              onChange={(e) => setGroup(g.id, { label: e.target.value })}
              placeholder="그룹 이름"
              maxLength={30}
              className="w-40 text-xs"
            />
            <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
              한 줄에
              <TextInput
                size="sm"
                type="number"
                min={1}
                max={GROUP_COLUMNS_MAX}
                value={g.columns}
                onChange={(e) =>
                  setGroup(g.id, { columns: Math.min(GROUP_COLUMNS_MAX, Math.max(1, Number(e.target.value) || 1)) })
                }
                className="w-14 text-xs"
              />
              개
            </label>
            <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
              간격
              <Range
                min={GROUP_GAP_MIN}
                max={GROUP_GAP_MAX}
                step={4}
                value={g.gap}
                onChange={(e) => setGroup(g.id, { gap: Number(e.target.value) })}
              />
              <span className="w-10 font-mono">{g.gap}px</span>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
              <Checkbox
                checked={g.itemWidth !== undefined}
                onChange={(e) =>
                  setGroup(g.id, { itemWidth: e.target.checked ? GROUP_ITEM_WIDTH_DEFAULT : undefined })
                }
              />
              위젯 폭 맞추기
            </label>
            {g.itemWidth !== undefined && (
              <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
                <Range
                  min={GROUP_ITEM_WIDTH_MIN}
                  max={GROUP_ITEM_WIDTH_MAX}
                  step={10}
                  value={g.itemWidth}
                  onChange={(e) => setGroup(g.id, { itemWidth: Number(e.target.value) })}
                />
                <span className="w-12 font-mono">{g.itemWidth}px</span>
              </label>
            )}
            <Button variant="danger" className="px-2" onClick={() => removeGroup(g.id)}>
              지우기
            </Button>
          </div>
        ))}
      </div>
      <span className="text-[11px] leading-relaxed text-[var(--tool-ink-subtle)]">
        그룹 이름표 옆 ✥를 끌어 자리를 옮기고, 위젯을 그룹으로 끌어 놓거나 그룹의 &ldquo;+ 위젯 추가&rdquo;를 누르면
        정해진 간격으로 줄 맞춰 들어가요. 그룹 순서대로 별자리 선이 이어져요. 미리보기의 &ldquo;화면에
        맞추기&rdquo;로 판 전체를 보고, 오른쪽 아래 미니맵을 눌러 원하는 곳으로 이동해요.
      </span>
    </div>
  );
}
