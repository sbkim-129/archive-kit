import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { WidgetChromeFields } from "./fields";
import { ImageDisplayFields } from "./ImageFields";
import { THUMBNAIL_DEFAULT_HIDDEN } from "../HomePairListWidget";
import type { HomePairListConfig } from "../HomePairListWidget";
import { Field, Select, TextInput } from "@/components/tool";

export function HomePairListConfigForm({ config, onChange }: WidgetConfigFormProps<HomePairListConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <Field>
        정렬
        <Select
          value={config.sortBy ?? "default"}
          onChange={(e) => onChange({ ...config, sortBy: e.target.value as HomePairListConfig["sortBy"] })}
        >
          <option value="default">등록 순</option>
          <option value="name">이름순</option>
          <option value="startDate">시작일 최신순</option>
          <option value="postCount">기록 많은 순</option>
        </Select>
      </Field>
      <Field>
        보여줄 개수
        <TextInput
          type="number"
          min={1}
          value={config.limit ?? ""}
          onChange={(e) => onChange({ ...config, limit: e.target.value ? Number(e.target.value) : undefined })}
          placeholder="전체"
        />
      </Field>
      <ImageDisplayFields
        value={config}
        onChange={(patch) => onChange({ ...config, ...patch })}
        hiddenLabel="썸네일 숨기기"
        defaultHidden={THUMBNAIL_DEFAULT_HIDDEN}
      />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
