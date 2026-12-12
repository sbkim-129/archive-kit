import { PAIR_CARD_DESIGN_OPTIONS } from "../PairCardDesigns";
import type { PairCardDesign } from "../PairCardDesigns";
import { ChoiceButton, Field } from "@/components/tool";

/** 설정 폼의 "디자인" 고르기. */
export function PairCardDesignField({
  value,
  onChange,
}: {
  value: PairCardDesign | undefined;
  onChange: (design: PairCardDesign) => void;
}) {
  const current = value ?? "default";
  return (
    <Field as="div">
      디자인
      <div className="grid grid-cols-2 gap-1.5">
        {PAIR_CARD_DESIGN_OPTIONS.map((opt) => (
          <ChoiceButton
            selected={current === opt.id}
            size="md"
            className="px-2"
            key={opt.id}
            onClick={() => onChange(opt.id)}
          >
            {opt.label}
          </ChoiceButton>
        ))}
      </div>
    </Field>
  );
}
