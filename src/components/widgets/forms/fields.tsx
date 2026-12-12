import type { SyncedPair } from "@/lib/notion/types";
import { CheckField, Field, RangeField, Segmented, Select, TextInput } from "@/components/tool";
import type { TextAlign, WidgetChromeConfig, WidgetMediaLayout, LinkConfig } from "../shared";

/** 위젯 설정 폼에서 텍스트 정렬을 고르는 공용 필드. */
export function TextAlignField({
  value,
  onChange,
  label = "정렬",
}: {
  value: TextAlign | undefined;
  onChange: (align: TextAlign) => void;
  label?: string;
}) {
  const options: { id: TextAlign; label: string }[] = [
    { id: "left", label: "왼쪽" },
    { id: "center", label: "가운데" },
    { id: "right", label: "오른쪽" },
  ];
  return (
    <Field as="div" label={label}>
      <Segmented options={options} value={value ?? "left"} onChange={onChange} />
    </Field>
  );
}

/** 위젯 설정 폼에서 글자 크기(px)를 조정하는 공용 필드. 비우면 defaultSize(디자인 기본값)를 쓴다. */
export function FontSizeField({
  value,
  onChange,
  defaultSize,
  label = "글자 크기",
  min = 9,
  max = 64,
}: {
  value: number | undefined;
  onChange: (fontSize: number | undefined) => void;
  defaultSize: number;
  label?: string;
  min?: number;
  max?: number;
}) {
  return (
    <RangeField
      label={label}
      min={min}
      max={max}
      value={value ?? defaultSize}
      onChange={onChange}
      format={(px) => `${px}px`}
    />
  );
}

/** 위젯 설정 폼에서 배경·이름 표시 여부를 고르는 공용 필드. 이름 캡션이 없는 위젯은 fields로 배경만 보여준다. */
export function WidgetChromeFields({
  value,
  onChange,
  fields = ["background", "label"],
}: {
  value: WidgetChromeConfig;
  onChange: (patch: Partial<WidgetChromeConfig>) => void;
  fields?: ("background" | "label")[];
}) {
  return (
    <div className="flex flex-col gap-2">
      {fields.includes("background") && (
        <CheckField
          label="배경 숨기기"
          checked={value.hideBackground ?? false}
          onChange={(e) => onChange({ hideBackground: e.target.checked })}
        />
      )}
      {fields.includes("label") && (
        <CheckField
          label="위젯 이름 숨기기"
          checked={value.hideLabel ?? false}
          onChange={(e) => onChange({ hideLabel: e.target.checked })}
        />
      )}
    </div>
  );
}

/** 위젯 설정 폼에서 이미지·글 배치를 고르는 공용 필드. */
export function MediaLayoutField({
  value,
  onChange,
  label = "이미지 배치",
}: {
  value: WidgetMediaLayout | undefined;
  onChange: (layout: WidgetMediaLayout) => void;
  label?: string;
}) {
  const options: { id: WidgetMediaLayout; label: string }[] = [
    { id: "side", label: "옆에" },
    { id: "top", label: "위에" },
    { id: "background", label: "배경으로" },
  ];
  return (
    <Field as="div" label={label}>
      <Segmented options={options} value={value ?? "side"} onChange={onChange} />
    </Field>
  );
}

/** 위젯 설정 폼에서 링크 주소를 입력하는 공용 필드. */
export function LinkField({
  value,
  onChange,
  label = "링크",
}: {
  value: LinkConfig;
  onChange: (patch: Partial<LinkConfig>) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Field label={`${label}(선택)`}>
        <TextInput
          value={value.linkUrl ?? ""}
          onChange={(e) => onChange({ linkUrl: e.target.value })}
          placeholder="https://... 또는 /pairs/..."
        />
      </Field>
      {value.linkUrl && (
        <CheckField
          label="새 탭에서 열기"
          checked={value.linkNewTab ?? false}
          onChange={(e) => onChange({ linkNewTab: e.target.checked })}
        />
      )}
    </div>
  );
}

/** 위젯 설정 폼에서 페어 하나를 고르는 공용 필드. */
export function PairSelectField({
  pairs,
  value,
  onChange,
  emptyLabel = "전체(고르지 않음)",
}: {
  pairs: SyncedPair[];
  value: string;
  onChange: (pairId: string) => void;
  emptyLabel?: string;
}) {
  return (
    <Field label="페어">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{emptyLabel}</option>
        {pairs.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}
