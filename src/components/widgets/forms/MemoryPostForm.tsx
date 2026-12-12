import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { PairSelectField, WidgetChromeFields, FontSizeField } from "./fields";
import { ImageDisplayFields } from "./ImageFields";
import { MEMORY_POST_DEFAULT_LABEL_SIZE, COVER_DEFAULT_HIDDEN } from "../MemoryPostWidget";
import type { MemoryPostConfig } from "../MemoryPostWidget";
import { Hint } from "@/components/tool";

export function MemoryPostConfigForm({ config, data, onChange }: WidgetConfigFormProps<MemoryPostConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <PairSelectField
        pairs={data.pairs}
        value={config.pairId ?? ""}
        emptyLabel="전체 페어 중에서"
        onChange={(pairId) => onChange({ ...config, pairId: pairId || undefined })}
      />
      <ImageDisplayFields
        value={config}
        onChange={(patch) => onChange({ ...config, ...patch })}
        hiddenLabel="커버 숨기기"
        defaultHidden={COVER_DEFAULT_HIDDEN}
      />
      <FontSizeField
        label="라벨 글자 크기"
        value={config.labelFontSize}
        defaultSize={MEMORY_POST_DEFAULT_LABEL_SIZE}
        onChange={(labelFontSize) => onChange({ ...config, labelFontSize })}
      />
      <Hint>
        매일 날짜에 따라 정해진 글 하나를 보여줘요. 오늘 어떤 글이 나올지는 못 골라요.
      </Hint>
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
