"use client";

import type { PageLayout } from "@/lib/layout/types";
import { SIDEBAR_DEFAULT, SIDEBAR_WIDTH_MAX, SIDEBAR_WIDTH_MIN } from "@/lib/layout/page-layout";
import { PAGE_TYPE_LIST, pageTypeOf } from "@/lib/layout/page-types";
import type { MyTemplates } from "./MyTemplateBar";
import { PAGE_TYPE_EDITORS } from "./page-types";
import { Checkbox, ChoiceButton, Range } from "@/components/tool";

/**
 * 홈·페어 편집 화면 위쪽의 "페이지 레이아웃" 칸(docs/features/page-types.md): 페이지 타입 고르기, 고른 타입의 설정,
 * 2단 고정 영역. 타입 목록은 등록부(lib/layout/page-types.ts), 타입별 설정 묶음은 편집 등록부(page-types/)에서 가져온다.
 * 타입을 바꿔도 위젯은 지우지 않는다 — 새 타입에 맞는 칸이 없으면 자유 배치로 돌아간다.
 */
export function PageLayoutEditor({
  pageLayout,
  onChange,
  currentTabId,
  currentTabLabel,
  myTemplates,
}: {
  pageLayout: PageLayout | undefined;
  /** "내 템플릿"(직접 짠 칸 모양) 목록과 저장(useMyTemplates). */
  myTemplates: MyTemplates;
  onChange: (next: PageLayout) => void;
  /** 지금 편집 중인 탭(다이어리에서는 장). 다이어리 면 배치는 장마다 따로다. */
  currentTabId: string;
  currentTabLabel: string;
}) {
  const type = pageTypeOf(pageLayout);
  const { Settings } = PAGE_TYPE_EDITORS[type];
  const sidebar = { ...SIDEBAR_DEFAULT, ...pageLayout?.sidebar };
  const sidebarOn = pageLayout?.sidebar?.enabled ?? false;
  function setSidebar(patch: Partial<typeof sidebar>) {
    onChange({ ...pageLayout, sidebar: { ...sidebar, ...patch } });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--tool-hairline)] px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-[var(--tool-ink-muted)]">페이지 타입</span>
        {PAGE_TYPE_LIST.map((t) => (
          <ChoiceButton
            selected={type === t.id}
            pill
            key={t.id}
            title={t.hint}
            onClick={() => onChange({ ...pageLayout, type: t.id })}
          >
            {t.label}
          </ChoiceButton>
        ))}
        <span className="text-xs text-[var(--tool-ink-subtle)]">{PAGE_TYPE_LIST.find((t) => t.id === type)?.hint}</span>
      </div>

      {Settings && (
        <Settings
          pageLayout={pageLayout}
          onChange={onChange}
          currentTabId={currentTabId}
          currentTabLabel={currentTabLabel}
          myTemplates={myTemplates}
        />
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm text-[var(--tool-ink-muted)]">
          <Checkbox checked={sidebarOn} onChange={(e) => setSidebar({ enabled: e.target.checked })} />
          2단 고정 영역
        </label>
        {sidebarOn ? (
          <>
            <div className="flex gap-1.5">
              <ChoiceButton selected={sidebar.side === "left"} pill onClick={() => setSidebar({ side: "left" })}>
                왼쪽
              </ChoiceButton>
              <ChoiceButton selected={sidebar.side === "right"} pill onClick={() => setSidebar({ side: "right" })}>
                오른쪽
              </ChoiceButton>
            </div>
            <label className="flex min-w-[220px] flex-1 items-center gap-2 text-xs text-[var(--tool-ink-subtle)]">
              폭
              <Range
                min={SIDEBAR_WIDTH_MIN}
                max={SIDEBAR_WIDTH_MAX}
                step={10}
                value={sidebar.width}
                onChange={(e) => setSidebar({ width: Number(e.target.value) })}
                className="flex-grow"
              />
              <span className="w-12 shrink-0 text-right font-mono">{sidebar.width}px</span>
            </label>
          </>
        ) : (
          <span className="text-xs text-[var(--tool-ink-subtle)]">
            켜면 옆에 스크롤해도 따라오는 칸 줄이 생겨요(프로필·메뉴·방명록 등). 모든 탭에 같이 보여요.
          </span>
        )}
      </div>
    </div>
  );
}