import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { PairSelectField, WidgetChromeFields, FontSizeField } from "./fields";
import { ImageDisplayFields } from "./ImageFields";
import { DDAY_DEFAULT_LABEL_SIZE, AVATAR_DEFAULT_HIDDEN } from "../DdayWidget";
import type { DdayConfig } from "../DdayWidget";
import { Field, TextInput } from "@/components/tool";

export function DdayConfigForm({ config, data, onChange }: WidgetConfigFormProps<DdayConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <PairSelectField
        pairs={data.pairs}
        value={config.pairId}
        emptyLabel="선택 안 함"
        onChange={(pairId) => onChange({ ...config, pairId })}
      />
      <Field>
        라벨
        <TextInput
          value={config.label ?? ""}
          onChange={(e) => onChange({ ...config, label: e.target.value })}
          placeholder="D-DAY"
        />
      </Field>
      <FontSizeField
        label="라벨 글자 크기"
        value={config.labelFontSize}
        defaultSize={DDAY_DEFAULT_LABEL_SIZE}
        onChange={(labelFontSize) => onChange({ ...config, labelFontSize })}
      />
      <ImageDisplayFields
        value={config}
        onChange={(patch) => onChange({ ...config, ...patch })}
        hiddenLabel="사진 숨기기"
        defaultHidden={AVATAR_DEFAULT_HIDDEN}
      />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
