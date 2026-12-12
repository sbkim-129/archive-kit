import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { TextAlignField, FontSizeField } from "./fields";
import { HOME_INTRO_DEFAULT_TITLE_SIZE, HOME_INTRO_DEFAULT_SUBTITLE_SIZE } from "../HomeIntroWidget";
import type { HomeIntroConfig } from "../HomeIntroWidget";
import { Field, TextInput } from "@/components/tool";

export function HomeIntroConfigForm({ config, onChange }: WidgetConfigFormProps<HomeIntroConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <Field>
        제목
        <TextInput value={config.title} onChange={(e) => onChange({ ...config, title: e.target.value })} />
      </Field>
      <Field>
        소개(선택)
        <TextInput
          value={config.subtitle}
          onChange={(e) => onChange({ ...config, subtitle: e.target.value })}
          placeholder="비우면 안 보여요"
        />
      </Field>
      <TextAlignField value={config.align} onChange={(align) => onChange({ ...config, align })} />
      <FontSizeField
        label="제목 글자 크기"
        value={config.titleFontSize}
        defaultSize={HOME_INTRO_DEFAULT_TITLE_SIZE}
        onChange={(titleFontSize) => onChange({ ...config, titleFontSize })}
      />
      <FontSizeField
        label="소개 글자 크기"
        value={config.subtitleFontSize}
        defaultSize={HOME_INTRO_DEFAULT_SUBTITLE_SIZE}
        onChange={(subtitleFontSize) => onChange({ ...config, subtitleFontSize })}
      />
    </div>
  );
}
