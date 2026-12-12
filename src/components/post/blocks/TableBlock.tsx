import type { RichTextItemResponse } from "@notionhq/client";
import type { StoredBlock } from "@/lib/notion/types";
import { RichText } from "../RichText";

/** 노션 표 블록의 속성. 행(table_row)은 자식 블록으로 따로 온다. */
export interface TableContent {
  table_width?: number;
  has_column_header?: boolean;
  has_row_header?: boolean;
}

interface TableRowContent {
  cells?: RichTextItemResponse[][];
}

/**
 * 노션 표. 첫 행/첫 열 머리글 설정을 그대로 따르고, 칸 색·선은 테마 색을 쓴다.
 * 표가 글 폭보다 넓으면 가로로 스크롤된다(모바일에서 칸이 찌그러지지 않게).
 */
export function TableBlock({ content, rows }: { content: TableContent | undefined; rows: StoredBlock[] }) {
  const visibleRows = rows
    .filter((row) => !row.removed && row.type === "table_row")
    .map((row) => (row.content as TableRowContent | undefined)?.cells ?? []);
  if (visibleRows.length === 0) return null;

  const width = Math.max(content?.table_width ?? 0, ...visibleRows.map((cells) => cells.length));
  const columnHeader = Boolean(content?.has_column_header);
  const rowHeader = Boolean(content?.has_row_header);
  const headerBg = "color-mix(in srgb, var(--pa-ink) 6%, transparent)";

  const renderRow = (cells: RichTextItemResponse[][], rowIndex: number, isHeadRow: boolean) => (
    <tr key={rowIndex}>
      {Array.from({ length: width }, (_, colIndex) => {
        const isHeader = isHeadRow || (rowHeader && colIndex === 0);
        const Cell = isHeader ? "th" : "td";
        return (
          <Cell
            key={colIndex}
            scope={isHeadRow ? "col" : isHeader ? "row" : undefined}
            className="border px-3 py-2 text-left align-top break-keep"
            style={{
              borderColor: "var(--pa-line)",
              background: isHeader ? headerBg : undefined,
              fontWeight: isHeader ? 600 : undefined,
              minWidth: 72,
            }}
          >
            <RichText items={cells[colIndex] ?? []} />
          </Cell>
        );
      })}
    </tr>
  );

  const [head, ...body] = visibleRows;
  return (
    <div className="pa-table pa-thin-scroll my-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm leading-relaxed">
        {columnHeader && <thead>{renderRow(head, 0, true)}</thead>}
        <tbody>
          {(columnHeader ? body : visibleRows).map((cells, i) => renderRow(cells, columnHeader ? i + 1 : i, false))}
        </tbody>
      </table>
    </div>
  );
}
