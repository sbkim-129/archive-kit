"use client";

import type { DesktopSetting } from "@/lib/layout/types";
import { DESKTOP_ASPECTS, DESKTOP_DEFAULT, desktopCells, desktopHeight, desktopTopInset } from "@/lib/layout/desktop";
import { DesktopCellsEditor } from "../DesktopCellsEditor";
import { MyTemplateBar } from "../MyTemplateBar";
import type { PageTypeSettingsProps } from "./shared";
import { ChoiceButton, TextInput } from "@/components/tool";

const DESKTOP_FRAMES: { id: NonNullable<DesktopSetting["frame"]>; label: string }[] = [
  { id: "window", label: "창" },
  { id: "monitor", label: "모니터" },
  { id: "none", label: "없음" },
];
const DESKTOP_DOCKS: { id: NonNullable<DesktopSetting["dock"]>; label: string }[] = [
  { id: "none", label: "칸 없음" },
  { id: "left", label: "왼쪽 아이콘 줄(4칸)" },
  { id: "bottom", label: "아래 독(6칸)" },
  { id: "custom", label: "✎ 직접 그리기" },
];

/** 한 화면 바탕화면 설정: 화면 비율·테두리·아이콘 칸(직접 그리기 포함)·창 제목. */
export function DesktopSettings({ pageLayout, onChange, myTemplates }: PageTypeSettingsProps) {
  const desktop = { ...DESKTOP_DEFAULT, ...pageLayout?.desktop };
  function setDesktop(patch: Partial<DesktopSetting>) {
    onChange({ ...pageLayout, desktop: { ...pageLayout?.desktop, ...patch } });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-[var(--tool-surface-1)] p-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">화면 비율</span>
          {DESKTOP_ASPECTS.map((a) => (
            <ChoiceButton
              selected={desktop.aspect === a.id}
              pill
              key={a.id}
              onClick={() => setDesktop({ aspect: a.id })}
            >
              {a.label}
            </ChoiceButton>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">테두리</span>
          {DESKTOP_FRAMES.map((f) => (
            <ChoiceButton
              selected={desktop.frame === f.id}
              pill
              key={f.id}
              onClick={() => setDesktop({ frame: f.id })}
            >
              {f.label}
            </ChoiceButton>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--tool-ink-subtle)]">아이콘 칸</span>
          {DESKTOP_DOCKS.map((d) => (
            <ChoiceButton
              selected={desktop.dock === d.id}
              pill
              key={d.id}
              onClick={() =>
                setDesktop(
                  d.id === "custom" && !pageLayout?.desktop?.cells?.length
                    ? // 처음 직접 그리면 지금 아이콘 칸 자리에서 출발한다.
                      {
                        dock: d.id,
                        cells: desktopCells(desktop).map(({ id, left, top, width, height }) => ({
                          id,
                          left,
                          top,
                          width,
                          height,
                        })),
                      }
                    : { dock: d.id },
                )
              }
            >
              {d.label}
            </ChoiceButton>
          ))}
        </div>
        {desktop.frame === "window" && (
          <TextInput
            size="sm"
            value={pageLayout?.desktop?.title ?? ""}
            onChange={(e) => setDesktop({ title: e.target.value || undefined })}
            placeholder="창 제목(비우면 사이트·페어 이름)"
            maxLength={40}
            className="w-56 text-xs"
          />
        )}
      </div>
      <MyTemplateBar
        kind="desktop"
        store={myTemplates}
        current={desktop.dock === "custom" ? { kind: "desktop", cells: pageLayout?.desktop?.cells ?? [] } : null}
        onApply={(t) => t.cells && setDesktop({ dock: "custom", cells: t.cells })}
      />
      {desktop.dock === "custom" && (
        <DesktopCellsEditor
          cells={pageLayout?.desktop?.cells ?? []}
          boardHeight={desktopHeight(desktop.aspect)}
          topInset={desktopTopInset(desktop)}
          onChange={(cells) => setDesktop({ cells })}
        />
      )}
      <span className="text-[11px] leading-relaxed text-[var(--tool-ink-subtle)]">
        스크롤 없이 화면에 딱 맞는 한 장이에요. 화면이 크면 판이 같이 커지고 작으면 줄어들어요. 탭을 나누면 탭마다
        바탕화면이 하나씩 생겨요. 아이콘 칸에는 버튼·사진 같은 작은 위젯을 넣으면 잘 어울려요.
      </span>
    </div>
  );
}
