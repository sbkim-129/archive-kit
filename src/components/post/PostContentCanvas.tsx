import type { StoredBlock } from "@/lib/notion/types";
import type { BlockSetting, LayoutItem } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import { LiveCanvas } from "@/components/canvas/LiveCanvas";
import { BlockRenderer } from "./BlockRenderer";

export function PostContentCanvas({
  blocks,
  items,
  blockSettings,
  widgetData,
}: {
  blocks: StoredBlock[];
  items: LayoutItem[];
  blockSettings: Record<string, BlockSetting>;
  widgetData?: WidgetDataContext;
}) {
  return (
    <LiveCanvas items={items} layout="freeform" widgetData={widgetData} className="pa-post-body">
      <BlockRenderer blocks={blocks} editable={items.length > 0} blockSettings={blockSettings} />
    </LiveCanvas>
  );
}
