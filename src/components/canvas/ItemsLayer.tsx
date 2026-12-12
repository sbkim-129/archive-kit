import type { LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { resolveStickerPosition, type BlockRect } from "@/lib/layout/sticker-position";
import { ItemVisual, itemClassName, itemDataAttrs } from "./ItemVisual";

/** 자유 배치(절대좌표) 레이어. 읽는 면(홈·페어·글)에서 저장된 위치·크기·회전 그대로 보여준다.
 * 위젯 안의 링크·버튼·입력창이 눌려야 하므로 클릭을 막지 않는다. */
export function ItemsLayer({
  items,
  blockRects,
  canvasWidth,
  hideMobileOnly,
  ready,
  widgetData,
}: {
  items: LayoutItem[];
  blockRects: BlockRect[];
  canvasWidth: number;
  /** true면 모바일에서 숨기기로 표시된 아이템을 뺀다 (글 상세: 여백 스티커 숨김). */
  hideMobileOnly: boolean;
  ready: boolean;
  widgetData: WidgetDataContext;
}) {
  return (
    <>
      {items.map((item) => {
        if (hideMobileOnly && item.mobile?.hide) return null;
        const pos = resolveStickerPosition(item.anchor, blockRects, canvasWidth);
        return (
          <div
            key={item.id}
            className={`absolute select-none ${itemClassName(item)}`}
            {...itemDataAttrs(item)}
            style={{
              left: pos.left,
              top: pos.top,
              width: item.size.w,
              height: item.size.h,
              transform: `rotate(${item.rotation}deg)`,
              zIndex: item.z,
              opacity: ready ? 1 : 0,
            }}
          >
            <ItemVisual item={item} widgetData={widgetData} />
          </div>
        );
      })}
    </>
  );
}
