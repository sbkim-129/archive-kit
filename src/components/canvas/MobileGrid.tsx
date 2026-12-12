import type { LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { ItemVisual, itemClassName, itemDataAttrs } from "./ItemVisual";

/**
 * 모바일 — 홈 그리드: 2칸 그리드, 아이템마다 order와 span(1 또는 2), 회전 해제, 장식 스티커 숨김. (DEV-SPEC 7장)
 * 홈·페어 편집 결과를 모바일에서 보여줄 때 쓴다. 글 상세는 이 그리드를 쓰지 않는다.
 */
export function MobileGrid({ items, widgetData }: { items: LayoutItem[]; widgetData: WidgetDataContext }) {
  const visible = items.filter((item) => !item.mobile?.hide);
  if (visible.length === 0) return null;

  return (
    <div className="mt-8 grid grid-cols-2 gap-3">
      {visible.map((item) => (
        <div
          key={item.id}
          className={itemClassName(item)}
          {...itemDataAttrs(item)}
          style={{
            gridColumn: `span ${item.mobile?.span ?? 1}`,
            order: item.mobile?.order ?? 0,
          }}
        >
          {item.kind === "sticker" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.assetId} alt="" className="mx-auto max-h-32 object-contain" />
          ) : (
            <div style={{ height: item.size.h }}>
              <ItemVisual item={item} widgetData={widgetData} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
