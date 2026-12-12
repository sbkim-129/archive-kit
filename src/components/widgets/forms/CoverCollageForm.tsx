import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { PairSelectField, WidgetChromeFields } from "./fields";
import type { CollageSource, CoverCollageConfig } from "../CoverCollageWidget";
import { ChoiceButton, Field, Hint, Select, TextInput } from "@/components/tool";

export function CoverCollageConfigForm({ config, data, onChange }: WidgetConfigFormProps<CoverCollageConfig>) {
  const source = config.source ?? "pairs";
  return (
    <div className="flex flex-col gap-3">
      <Field>
        무엇을 모을까요
        <Select value={source} onChange={(e) => onChange({ ...config, source: e.target.value as CollageSource })}>
          <option value="pairs">페어 커버</option>
          <option value="posts">글 커버</option>
        </Select>
      </Field>
      {source === "posts" && (
        <PairSelectField
          pairs={data.pairs}
          value={config.pairId ?? ""}
          emptyLabel="전체 페어 중에서"
          onChange={(pairId) => onChange({ ...config, pairId: pairId || undefined })}
        />
      )}
      <Field as="div">
        배치
        <div className="flex gap-1.5">
          {(
            [
              { id: "grid" as const, label: "격자로 채우기" },
              { id: "scroll" as const, label: "가로로 스크롤" },
            ]
          ).map((opt) => (
            <ChoiceButton
              selected={(config.layout ?? "grid") === opt.id}
              size="md"
              className="flex-grow"
              key={opt.id}
              onClick={() => onChange({ ...config, layout: opt.id })}
            >
              {opt.label}
            </ChoiceButton>
          ))}
        </div>
      </Field>
      <Field>
        보여줄 개수
        <TextInput
          type="number"
          min={1}
          max={30}
          value={config.limit ?? 9}
          onChange={(e) => onChange({ ...config, limit: Number(e.target.value) || 9 })}
        />
      </Field>
      <Hint>
        커버 이미지가 없는 페어·글은 목록에서 빠져요.
      </Hint>
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} fields={["background"]} />
    </div>
  );
}
