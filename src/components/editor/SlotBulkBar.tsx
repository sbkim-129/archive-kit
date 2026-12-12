"use client";

import { Button } from "@/components/tool";

/**
 * 미리보기 위 칸 한꺼번에 정리 버튼(docs/features/page-types.md). 페이지 타입을 바꾼 뒤 자유 배치 위젯이 칸 위에 겹쳐 있을 때
 * "빈 칸 자동 채우기"로 위에서부터 차례로 넣고, "칸 모두 비우기"로 다시 꺼낸다. 둘 다 되돌리기 한 번으로 취소된다.
 */
export function SlotBulkBar({
  fillable,
  pageSlotted,
  onAutoFill,
  onEmpty,
}: {
  fillable: { widgets: number; empty: number };
  pageSlotted: number;
  onAutoFill: () => void;
  onEmpty: () => void;
}) {
  if (fillable.empty === 0 && pageSlotted === 0) return null;
  const willFill = Math.min(fillable.widgets, fillable.empty);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button
        pill
        onClick={onAutoFill}
        disabled={willFill === 0}
        title="자유 배치 위젯을 위에서부터 차례로 빈 칸에 넣어요"
      >
        빈 칸 자동 채우기{willFill > 0 ? ` (${willFill}개)` : ""}
      </Button>
      <Button
        pill
        onClick={onEmpty}
        disabled={pageSlotted === 0}
        title="칸에 든 위젯을 넣기 전 자리로 꺼내요(고정 영역은 그대로)"
      >
        칸 모두 비우기
      </Button>
    </div>
  );
}
