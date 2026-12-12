import { ImageDisplayFields } from "./ImageFields";
import { FIELD_LABELS, DEFAULT_BANNER_HEIGHT, BANNER_DEFAULT_HIDDEN, photoDefaultHidden } from "../pair-info";
import type { InfoField, PairInfoConfig } from "../pair-info";
import { ChoiceButton, Field, Range } from "@/components/tool";

const ALL_FIELDS: InfoField[] = ["character", "relationship", "startDate", "status", "keywords", "postCount"];

/** 보여줄 항목 고르기(알약 버튼). fields를 주면 그 항목만 보여준다. */
export function InfoFieldToggles({
  hidden,
  onChange,
  fields = ALL_FIELDS,
}: {
  hidden: InfoField[];
  onChange: (hideFields: InfoField[] | undefined) => void;
  fields?: InfoField[];
}) {
  function toggleField(field: InfoField) {
    const next = hidden.includes(field) ? hidden.filter((f) => f !== field) : [...hidden, field];
    onChange(next.length > 0 ? next : undefined);
  }
  return (
    <Field as="div">
      보여줄 항목
      <div className="flex flex-wrap gap-1.5">
        {fields.map((field) => {
          const active = !hidden.includes(field);
          return (
            <ChoiceButton
              selected={active}
              pill
              className="px-3"
              key={field}
              onClick={() => toggleField(field)}
            >
              {FIELD_LABELS[field]}
            </ChoiceButton>
          );
        })}
      </div>
    </Field>
  );
}

/** 레이아웃별 사진(배너·2단 사진·동그란 사진) 설정 + 배너 높이 + 보여줄 항목. */
export function PairInfoAppearanceFields({
  config,
  onChange,
}: {
  config: PairInfoConfig;
  onChange: (next: PairInfoConfig) => void;
}) {
  const hidden = config.hideFields ?? [];
  const layout = config.layout ?? "table";
  const imageDefaultHidden = layout === "table" ? BANNER_DEFAULT_HIDDEN : photoDefaultHidden(layout);
  const usesBanner = layout === "table" || layout === "tiles" || layout === "sheet";

  return (
    <>
      <ImageDisplayFields
        value={config}
        onChange={(patch) => onChange({ ...config, ...patch })}
        hiddenLabel={
          usesBanner ? "배너 숨기기" : layout === "split" ? "사진 숨기기 (숨기면 색 무늬)" : "동그란 사진 숨기기"
        }
        defaultHidden={imageDefaultHidden}
      />
      {usesBanner && !(config.imageHidden ?? BANNER_DEFAULT_HIDDEN) && (
        <Field inline>
          배너 높이
          <Range
            min={60}
            max={280}
            step={4}
            value={config.bannerHeight ?? DEFAULT_BANNER_HEIGHT}
            onChange={(e) => onChange({ ...config, bannerHeight: Number(e.target.value) })}
            className="flex-grow"
          />
          <span className="w-10 shrink-0 text-right font-mono text-xs">
            {config.bannerHeight ?? DEFAULT_BANNER_HEIGHT}px
          </span>
        </Field>
      )}
      <InfoFieldToggles hidden={hidden} onChange={(hideFields) => onChange({ ...config, hideFields })} />
    </>
  );
}
