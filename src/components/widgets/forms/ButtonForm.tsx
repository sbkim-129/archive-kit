import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { LinkField, FontSizeField } from "./fields";
import { BUTTON_DEFAULT_FONT_SIZE, DEFAULT_COPIED_LABEL } from "../ButtonWidget";
import type { ButtonConfig } from "../ButtonWidget";
import { ChoiceButton, Field, TextArea, TextInput } from "@/components/tool";

const ACTION_OPTIONS: { id: NonNullable<ButtonConfig["action"]>; label: string }[] = [
  { id: "link", label: "링크로 이동" },
  { id: "copy", label: "텍스트 복사" },
];

const STYLE_OPTIONS: { id: NonNullable<ButtonConfig["style"]>; label: string }[] = [
  { id: "filled", label: "채운 버튼" },
  { id: "outline", label: "외곽선 버튼" },
];

export function ButtonConfigForm({ config, onChange }: WidgetConfigFormProps<ButtonConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <Field>
        버튼 글자
        <TextInput value={config.text} onChange={(e) => onChange({ ...config, text: e.target.value })} />
      </Field>
      <Field as="div">
        버튼 모양
        <div className="flex gap-1.5">
          {STYLE_OPTIONS.map((opt) => (
            <ChoiceButton
              selected={(config.style ?? "filled") === opt.id}
              size="md"
              className="flex-grow"
              key={opt.id}
              onClick={() => onChange({ ...config, style: opt.id })}
            >
              {opt.label}
            </ChoiceButton>
          ))}
        </div>
      </Field>
      <FontSizeField
        value={config.fontSize}
        defaultSize={BUTTON_DEFAULT_FONT_SIZE}
        onChange={(fontSize) => onChange({ ...config, fontSize })}
      />
      <Field as="div">
        누르면
        <div className="flex gap-1.5">
          {ACTION_OPTIONS.map((opt) => (
            <ChoiceButton
              selected={(config.action ?? "link") === opt.id}
              size="md"
              className="flex-grow"
              key={opt.id}
              onClick={() => onChange({ ...config, action: opt.id })}
            >
              {opt.label}
            </ChoiceButton>
          ))}
        </div>
      </Field>
      {config.action === "copy" ? (
        <>
          <Field>
            복사될 텍스트
            <TextArea
              value={config.copyText ?? ""}
              onChange={(e) => onChange({ ...config, copyText: e.target.value })}
              rows={5}
              placeholder="방문자가 버튼을 누르면 이 글자가 복사돼요. 여러 줄도 돼요."
              className="p-2"
            />
          </Field>
          <Field>
            복사한 뒤 보여줄 문구
            <TextInput
              value={config.copiedLabel ?? ""}
              onChange={(e) => onChange({ ...config, copiedLabel: e.target.value })}
              placeholder={DEFAULT_COPIED_LABEL}
            />
          </Field>
        </>
      ) : (
        <LinkField value={config} onChange={(patch) => onChange({ ...config, ...patch })} label="이동할 링크" />
      )}
    </div>
  );
}
