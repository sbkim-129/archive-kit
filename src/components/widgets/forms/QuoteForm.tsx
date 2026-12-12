import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { TextAlignField, WidgetChromeFields } from "./fields";
import { WidgetImageField } from "./ImageFields";
import type { QuoteConfig } from "../QuoteWidget";
import { Field, TextArea } from "@/components/tool";

export function QuoteConfigForm({ config, onChange }: WidgetConfigFormProps<QuoteConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <Field>
        문구
        <TextArea value={config.text} onChange={(e) => onChange({ ...config, text: e.target.value })} rows={4} />
      </Field>
      <TextAlignField value={config.align} onChange={(align) => onChange({ ...config, align })} />
      <WidgetImageField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
