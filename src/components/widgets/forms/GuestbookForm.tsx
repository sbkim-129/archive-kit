"use client";

import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { WidgetChromeFields } from "./fields";
import { WidgetImageField } from "./ImageFields";
import type { GuestbookConfig } from "../GuestbookWidget";
import { Field, TextInput } from "@/components/tool";

export function GuestbookConfigForm({ config, onChange }: WidgetConfigFormProps<GuestbookConfig>) {
  return (
    <div className="flex flex-col gap-3">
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
      <WidgetImageField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
