"use client";

import { PillTabs } from "@/components/tool";

type Tab = "theme" | "sticker" | "block";

const ALL_TABS: { id: Tab; label: string }[] = [
  { id: "sticker", label: "스티커·위젯" },
  { id: "theme", label: "테마" },
  { id: "block", label: "블록" },
];

export function RightPanel({
  active,
  onChange,
  tabs = ALL_TABS,
  children,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
  /** 홈·페어는 블록별 설정이 없어서 테마·스티커만 보여준다. */
  tabs?: { id: Tab; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex w-[336px] shrink-0 flex-col border-l border-[var(--tool-hairline)] bg-[var(--tool-surface-1)]">
      <PillTabs
        options={tabs}
        value={active}
        onChange={onChange}
        fill
        className="border-b border-[var(--tool-hairline)] p-3"
      />
      <div className="flex-grow overflow-y-auto">{children}</div>
    </div>
  );
}

export type { Tab };
