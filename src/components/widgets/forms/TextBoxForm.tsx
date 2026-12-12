"use client";

import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { LinkField, TextAlignField, FontSizeField } from "./fields";
import { WidgetImageField } from "./ImageFields";
import { TEXT_BOX_DEFAULT_FONT_SIZE } from "../TextBoxWidget";
import type { TextBoxConfig } from "../TextBoxWidget";
import { CheckField, Field, TextArea } from "@/components/tool";

export function TextBoxConfigForm({ config, onChange }: WidgetConfigFormProps<TextBoxConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <Field>
        내용
        <TextArea value={config.text} onChange={(e) => onChange({ ...config, text: e.target.value })} rows={4} />
      </Field>
      <TextAlignField value={config.align} onChange={(align) => onChange({ ...config, align })} />
      <FontSizeField
        value={config.fontSize}
        defaultSize={TEXT_BOX_DEFAULT_FONT_SIZE}
        onChange={(fontSize) => onChange({ ...config, fontSize })}
      />
      <CheckField
        label="배경 보이기(테마 카드 배경을 따라감)"
        checked={config.background ?? false}
        onChange={(e) => onChange({ ...config, background: e.target.checked })}
      />
      <CheckField
        label="접고 펴기(첫 줄만 보이다가 &ldquo;더보기&rdquo;로 펼치기)"
        checked={config.collapsible ?? false}
        onChange={(e) => onChange({ ...config, collapsible: e.target.checked })}
      />
      <WidgetImageField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <LinkField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
