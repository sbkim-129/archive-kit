import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { PairSelectField, WidgetChromeFields } from "./fields";
import { WidgetImageField } from "./ImageFields";
import type { CalendarConfig } from "../CalendarWidget";

export function CalendarConfigForm({ config, data, onChange }: WidgetConfigFormProps<CalendarConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <PairSelectField
        pairs={data.pairs}
        value={config.pairId}
        emptyLabel="전체"
        onChange={(pairId) => onChange({ ...config, pairId })}
      />
      <WidgetImageField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
