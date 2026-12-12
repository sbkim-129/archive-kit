"use client";

import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { PairSelectField, WidgetChromeFields } from "./fields";
import { WidgetImageField } from "./ImageFields";
import type { TagCloudConfig } from "../TagCloudWidget";
import { Field, Hint, TextInput } from "@/components/tool";

export function TagCloudConfigForm({ config, data, onChange }: WidgetConfigFormProps<TagCloudConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <PairSelectField
        pairs={data.pairs}
        value={config.pairId ?? ""}
        emptyLabel="전체 페어 중에서"
        onChange={(pairId) => onChange({ ...config, pairId: pairId || undefined })}
      />
      <Field>
        태그 눌렀을 때 보여줄 글 개수
        <TextInput
          type="number"
          min={1}
          value={config.limit ?? 6}
          onChange={(e) => onChange({ ...config, limit: Number(e.target.value) || 6 })}
        />
      </Field>
      <Hint>
        태그를 누르면 그 태그가 붙은 글 목록이 바로 아래에 나와요.
      </Hint>
      <WidgetImageField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} fields={["background"]} />
    </div>
  );
}
