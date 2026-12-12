import type { CSSProperties, ReactNode } from "react";
import type { EditorialSetting } from "@/lib/layout/types";
import { EDITORIAL_GAP, editorialShape, editorialTemplate, type EditorialSlot } from "@/lib/layout/editorial";
import { cellAtFirstColumn, cellInFirstRow, gridCells, gridTemplateAreas } from "@/lib/layout/grid-shape";

/**
 * 에디토리얼 지면(잡지·신문 템플릿의 칸 격자). 방문자 화면과 편집 화면이 같이 쓰고, 칸 안에 무엇을 그릴지는
 * renderSlot이 정한다(null이면 그 칸은 구분선까지 통째로 안 그린다 — 방문자 화면의 빈 칸).
 * 자유 배치 판 안에 놓여서 스티커·위젯이 그 위나 바깥 여백에 겹쳐 올라갈 수 있다.
 */
export function EditorialGrid({
  setting,
  renderSlot,
}: {
  setting: EditorialSetting;
  renderSlot: (slot: EditorialSlot) => ReactNode;
}) {
  const { custom, shape } = editorialShape(setting);
  const slots: EditorialSlot[] = gridCells(shape).map((c) => ({ id: c.id, label: c.label }));
  const rules = setting.rules ?? true;
  const half = { column: EDITORIAL_GAP.column / 2, row: EDITORIAL_GAP.row / 2 };
  const paperStyle: CSSProperties = setting.paper
    ? {
        padding: 28,
        backgroundColor: "var(--pa-card, var(--pa-paper))",
        borderRadius: "var(--pa-radius)",
        boxShadow: "var(--pa-shadow)",
        border: "var(--pa-border-width) solid var(--pa-line)",
      }
    : {};

  return (
    <div
      className="pa-editorial relative mx-auto"
      data-template={custom ? "custom" : editorialTemplate(setting.template).id}
      style={{
        width: `${setting.width ?? 100}%`,
        display: "grid",
        gridTemplateColumns: shape.cols.map((c) => `${c}fr`).join(" "),
        // 줄 높이: 최소 높이(px)가 있으면 그만큼은 확보하고, 위젯이 더 크면 늘어난다.
        gridTemplateRows: shape.rows.map((h) => (h > 0 ? `minmax(${h}px, auto)` : "auto")).join(" "),
        gridTemplateAreas: gridTemplateAreas(shape),
        // 구분선을 쓰면 간격의 절반은 선 앞, 절반은 선 뒤(칸 안쪽 여백)로 나눠서 선이 가운데쯤 오게 한다.
        columnGap: rules ? half.column : EDITORIAL_GAP.column,
        rowGap: rules ? half.row : EDITORIAL_GAP.row,
        ...paperStyle,
      }}
    >
      {slots.map((slot) => {
        const content = renderSlot(slot);
        if (content === null || content === undefined) return null;
        const firstCol = cellAtFirstColumn(shape, slot.id);
        const firstRow = cellInFirstRow(shape, slot.id);
        return (
          <div
            key={slot.id}
            className="pa-editorial-cell flex min-w-0 flex-col"
            data-slot={slot.id}
            style={{
              gridArea: slot.id,
              ...(rules && !firstCol
                ? { borderLeft: "1px solid var(--pa-line)", paddingLeft: half.column }
                : undefined),
              ...(rules && !firstRow ? { borderTop: "1px solid var(--pa-line)", paddingTop: half.row } : undefined),
            }}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}
