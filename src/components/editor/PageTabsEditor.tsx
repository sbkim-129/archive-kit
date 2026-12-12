"use client";

import type { PageTabs, PageTabStyle } from "@/lib/layout/types";
import { MAIN_TAB_ID, tabList } from "@/lib/layout/page-tabs";
import { Button, ChoiceButton, Select, TextInput } from "@/components/tool";

const STYLE_OPTIONS: { id: PageTabStyle; label: string }[] = [
  { id: "auto", label: "테마 따라" },
  { id: "underline", label: "밑줄" },
  { id: "pill", label: "알약" },
  { id: "box", label: "상자" },
];

/**
 * 홈·페어 편집 화면 위쪽의 탭 관리 줄. 탭을 고르면 아래 캔버스가 그 탭의 스티커·위젯으로 바뀐다.
 * 첫 탭은 원래 페이지 내용이라 지우거나 옮길 수 없고, 이름만 바꿀 수 있다.
 * 펼친 다이어리에서는 탭이 책의 "장"이라 noun="장"으로 부른다(데이터는 같다).
 */
export function PageTabsEditor({
  pageTabs,
  activeTabId,
  onSelectTab,
  onChange,
  defaultMainLabel,
  noun = "탭",
}: {
  pageTabs: PageTabs | undefined;
  activeTabId: string;
  onSelectTab: (id: string) => void;
  /** 바뀐 탭 설정. 새로 만든 탭이 있으면 그 id도 같이 넘겨서 바로 그 탭으로 옮겨 갈 수 있게 한다. */
  onChange: (next: PageTabs, focusTabId?: string) => void;
  /** 처음 탭을 나눌 때 첫 탭에 붙일 이름(예: "홈", "소개"). */
  defaultMainLabel: string;
  /** 화면에 보일 이름("탭" 또는 다이어리의 "장"). 둘 다 받침이 있어서 조사는 같다. */
  noun?: "탭" | "장";
}) {
  const tabs = tabList(pageTabs);
  const base: PageTabs = pageTabs ?? { mainLabel: defaultMainLabel, tabs: [], style: "auto" };

  function addTab() {
    const id = crypto.randomUUID().slice(0, 8);
    onChange({ ...base, tabs: [...base.tabs, { id, label: `${noun} ${base.tabs.length + 2}`, items: [] }] }, id);
  }

  if (tabs.length === 0) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--tool-hairline)] px-4 py-3">
        <span className="text-sm text-[var(--tool-ink-subtle)]">
          {noun === "장"
            ? "장을 늘리면 책장을 넘기듯 장마다 스티커·위젯을 따로 꾸밀 수 있어요."
            : "페이지를 탭으로 나누면 탭마다 스티커·위젯을 따로 꾸밀 수 있어요."}
        </span>
        <Button className="shrink-0" onClick={addTab}>
          {noun === "장" ? "+ 장 추가" : "+ 탭 나누기"}
        </Button>
      </div>
    );
  }

  const activeIndex = base.tabs.findIndex((t) => t.id === activeTabId);
  const isMain = activeTabId === MAIN_TAB_ID;
  const activeLabel = isMain ? base.mainLabel : (base.tabs[activeIndex]?.label ?? "");

  function rename(label: string) {
    if (isMain) onChange({ ...base, mainLabel: label });
    else onChange({ ...base, tabs: base.tabs.map((t) => (t.id === activeTabId ? { ...t, label } : t)) });
  }

  function move(direction: -1 | 1) {
    const to = activeIndex + direction;
    if (activeIndex < 0 || to < 0 || to >= base.tabs.length) return;
    const next = [...base.tabs];
    [next[activeIndex], next[to]] = [next[to], next[activeIndex]];
    onChange({ ...base, tabs: next });
  }

  function remove() {
    const tab = base.tabs[activeIndex];
    if (!tab) return;
    if (
      tab.items.length > 0 &&
      !window.confirm(`"${tab.label}" ${noun}과 그 안의 스티커·위젯 ${tab.items.length}개를 지울까요?`)
    ) {
      return;
    }
    onChange({ ...base, tabs: base.tabs.filter((t) => t.id !== tab.id) }, MAIN_TAB_ID);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] px-4 py-3">
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
        <span className="mr-1 shrink-0 text-xs text-[var(--tool-ink-subtle)]">편집할 {noun}</span>
        {tabs.map((tab) => (
          <ChoiceButton
            selected={tab.id === activeTabId}
            pill
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.label || "(이름 없음)"}
          </ChoiceButton>
        ))}
        <Button className="shrink-0" onClick={addTab}>
          + {noun} 추가
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TextInput
          size="sm"
          className="w-40 min-w-0"
          aria-label={`${noun} 이름`}
          value={activeLabel}
          onChange={(e) => rename(e.target.value)}
          placeholder={`${noun} 이름`}
        />
        {!isMain && (
          <>
            <Button
              className="shrink-0"
              onClick={() => move(-1)}
              disabled={activeIndex <= 0}
              title="앞으로"
            >
              ◀
            </Button>
            <Button
              className="shrink-0"
              onClick={() => move(1)}
              disabled={activeIndex >= base.tabs.length - 1}
              title="뒤로"
            >
              ▶
            </Button>
            <Button className="shrink-0 hover:!text-red-400" onClick={remove}>
              이 {noun} 지우기
            </Button>
          </>
        )}
        <span className="mx-1 h-5 w-px bg-[var(--tool-hairline)]" />
        <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
          모양
          <Select
            size="sm"
            className="w-auto min-w-0"
            value={base.style ?? "auto"}
            onChange={(e) => onChange({ ...base, style: e.target.value as PageTabStyle })}
          >
            {STYLE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex items-center gap-1.5 text-xs text-[var(--tool-ink-subtle)]">
          정렬
          <Select
            size="sm"
            className="w-auto min-w-0"
            value={base.align ?? "left"}
            onChange={(e) => onChange({ ...base, align: e.target.value as "left" | "center" })}
          >
            <option value="left">왼쪽</option>
            <option value="center">가운데</option>
          </Select>
        </label>
      </div>
      {isMain && (
        <p className="text-[11px] text-[var(--tool-ink-subtle)]">
          {noun === "장"
            ? "첫 장은 원래 페이지 내용이라 지우거나 옮길 수 없어요. 다른 장을 다 지우면 한 장짜리 책이 돼요."
            : "첫 탭은 원래 페이지 내용이라 지우거나 옮길 수 없어요. 다른 탭을 다 지우면 탭 줄이 사라져요."}
        </p>
      )}
    </div>
  );
}
