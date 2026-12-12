import type { ReactNode } from "react";
import type { DiarySetting } from "@/lib/layout/types";
import { DIARY_FACE_PADDING, faceShape, facesOf, type DiarySide } from "@/lib/layout/diary";
import { gridCells, gridTemplateAreas } from "@/lib/layout/grid-shape";

/**
 * 펼친 다이어리의 한 장(양면) — 종이·가운데 접힌 그림자·제본 장식과 면마다의 칸 격자.
 * 방문자 화면과 편집 화면이 같이 쓰고, 칸 안에 무엇을 그릴지는 renderSlot이 정한다(null이면 빈 칸).
 * 자유 배치 판 안에 깔려서, 스티커·위젯이 그 위에 올라간다.
 */
export function DiarySpread({
  setting,
  tabId,
  height,
  pageNumbers,
  renderSlot,
}: {
  setting: DiarySetting & { binding: NonNullable<DiarySetting["binding"]> };
  tabId: string;
  height: number;
  /** 양쪽 아래 귀퉁이에 적을 쪽 번호. */
  pageNumbers?: [number, number];
  renderSlot: (slotId: string, label: string) => ReactNode;
}) {
  const faces = facesOf(setting, tabId);
  const pad = DIARY_FACE_PADDING;

  function face(side: DiarySide) {
    const { custom, shape } = faceShape(setting, tabId, side);
    return (
      <div
        className="pa-diary-face absolute top-0 bottom-0 flex flex-col"
        data-side={side}
        data-face={custom ? "custom" : faces[side]}
        style={{
          [side]: 0,
          width: "50%",
          paddingTop: pad.top,
          paddingBottom: pad.bottom,
          paddingLeft: side === "left" ? pad.outer : pad.inner,
          paddingRight: side === "left" ? pad.inner : pad.outer,
        }}
      >
        {shape && (
          <div
            className="grid min-h-0 flex-1 gap-4"
            style={{
              gridTemplateColumns: shape.cols.map((c) => `minmax(0, ${c}fr)`).join(" "),
              gridTemplateRows: shape.rows.map((r) => `minmax(0, ${r}fr)`).join(" "),
              gridTemplateAreas: gridTemplateAreas(shape),
            }}
          >
            {gridCells(shape).map((cell) => (
              <div
                key={cell.id}
                className="pa-diary-cell flex min-h-0 min-w-0 flex-col"
                data-slot={cell.id}
                style={{ gridArea: cell.id }}
              >
                {renderSlot(cell.id, `${side === "left" ? "왼쪽" : "오른쪽"} 면 · ${cell.label}`)}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="pa-diary-spread relative w-full overflow-hidden"
      data-tab={tabId}
      style={{
        height,
        borderRadius: 8,
        backgroundColor: "var(--pa-paper)",
        boxShadow: "0 18px 40px rgba(0,0,0,0.16), 0 2px 6px rgba(0,0,0,0.08)",
      }}
    >
      {/* 종이 질감(테마 바탕 무늬)과 가운데 접힌 그림자. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "var(--pa-texture-image)", backgroundSize: "var(--pa-texture-size)", opacity: 0.6 }}
      />
      <div
        aria-hidden
        className="pa-diary-fold pointer-events-none absolute top-0 bottom-0 left-1/2 w-16 -translate-x-1/2"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.06) 35%, rgba(0,0,0,0.16) 50%, rgba(0,0,0,0.06) 65%, transparent 100%)",
        }}
      />
      {setting.binding === "rings" && (
        <div
          aria-hidden
          className="pa-diary-binding pointer-events-none absolute top-0 bottom-0 left-1/2 w-7 -translate-x-1/2"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='46'%3E%3Ccircle cx='5' cy='23' r='2.6' fill='rgba(0,0,0,0.3)'/%3E%3Ccircle cx='23' cy='23' r='2.6' fill='rgba(0,0,0,0.3)'/%3E%3Cpath d='M5 23 C5 14 23 14 23 23' fill='none' stroke='%238a8a8a' stroke-width='2.6' stroke-linecap='round'/%3E%3Cpath d='M5 23 C5 15 23 15 23 23' fill='none' stroke='%23dcdcdc' stroke-width='1' stroke-linecap='round'/%3E%3C/svg%3E\")",
            backgroundRepeat: "repeat-y",
            backgroundPosition: "center 10px",
          }}
        />
      )}
      {setting.binding === "stitch" && (
        <div
          aria-hidden
          className="pa-diary-binding pointer-events-none absolute top-3 bottom-3 left-1/2 -translate-x-1/2"
          style={{ borderLeft: "2px dashed color-mix(in srgb, var(--pa-accent) 60%, transparent)" }}
        />
      )}
      {face("left")}
      {face("right")}
      {pageNumbers && (
        <>
          <span
            className="pa-diary-page-number pointer-events-none absolute bottom-3 left-6 text-[11px]"
            style={{ color: "var(--pa-ink-faint)" }}
          >
            {pageNumbers[0]}
          </span>
          <span
            className="pa-diary-page-number pointer-events-none absolute right-6 bottom-3 text-[11px]"
            style={{ color: "var(--pa-ink-faint)" }}
          >
            {pageNumbers[1]}
          </span>
        </>
      )}
    </div>
  );
}
