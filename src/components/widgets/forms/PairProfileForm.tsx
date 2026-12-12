import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { MediaLayoutField, PairSelectField, WidgetChromeFields } from "./fields";
import { EntryImageField, ImageDisplayFields } from "./ImageFields";
import { PairCardDesignField } from "./PairCardDesignField";
import { designUsesPhoto } from "../PairCardDesigns";
import { InfoFieldToggles, PairInfoAppearanceFields } from "./PairInfoFields";
import type { InfoField } from "../pair-info";
import { resolvePair } from "../PairProfileWidget";
import type { PairProfileStyle, CharacterProfile, PairProfileConfig } from "../PairProfileWidget";
import { ChoiceButton, Field, TextArea } from "@/components/tool";

/** 새로 놓을 때: 가장 많이 쓰던 모양(커버 사진을 깐 카드, 위젯 이름 숨김, "상태" 칸 숨김)으로 시작한다. */

const STYLE_OPTIONS: { id: PairProfileStyle; label: string }[] = [
  { id: "card", label: "카드" },
  { id: "table", label: "표" },
  { id: "split", label: "2단" },
  { id: "hero", label: "가운데 소개" },
  { id: "tiles", label: "타일" },
  { id: "sheet", label: "시트" },
  { id: "duo", label: "두 사람" },
];

const DUO_FIELDS: InfoField[] = ["relationship", "startDate", "keywords", "postCount", "status"];

function CharacterFields({
  title,
  value,
  onChange,
}: {
  title: string;
  value: CharacterProfile | undefined;
  onChange: (next: CharacterProfile) => void;
}) {
  const profile = value ?? {};
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
      <span className="text-xs text-[var(--tool-ink-subtle)]">{title}</span>
      <EntryImageField
        entry={profile}
        onChange={(patch) => onChange({ ...profile, ...patch })}
        uploadLabel="사진 올리기"
      />
      <TextArea
        value={profile.intro ?? ""}
        onChange={(e) => onChange({ ...profile, intro: e.target.value || undefined })}
        placeholder="한 줄 소개 (비우면 안 보여요)"
        rows={2}
      />
    </div>
  );
}

export function PairProfileConfigForm({ config, data, onChange }: WidgetConfigFormProps<PairProfileConfig>) {
  const set = (patch: Partial<PairProfileConfig>) => onChange({ ...config, ...patch });
  const style = config.style ?? "card";
  const design = config.cardDesign ?? "default";
  const onPairPage = Boolean(data.currentPairId);
  const pair = resolvePair(config, data);
  const linkPossible = pair ? pair.id !== data.currentPairId : true;

  return (
    <div className="flex flex-col gap-4">
      <PairSelectField
        pairs={data.pairs}
        value={config.pairId ?? ""}
        emptyLabel={onPairPage ? "이 페이지의 페어" : "선택 안 함"}
        onChange={(pairId) => set({ pairId: pairId || undefined })}
      />

      <Field as="div">
        모양
        <div className="grid grid-cols-3 gap-1.5">
          {STYLE_OPTIONS.map((opt) => (
            <ChoiceButton
              selected={style === opt.id}
              size="md"
              className="px-2"
              key={opt.id}
              // 모양마다 사진 기본값이 달라서, 바꿀 때 사진 보이기 설정은 비워 새 모양의 기본값을 따르게 한다.
              onClick={() => set({ style: opt.id, imageHidden: undefined })}
            >
              {opt.label}
            </ChoiceButton>
          ))}
        </div>
      </Field>

      <label className="flex items-start gap-2 text-sm text-[var(--tool-ink-muted)]">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={config.link ?? true}
          onChange={(e) => set({ link: e.target.checked })}
        />
        <span>
          누르면 페어 페이지로 이동
          {!linkPossible && (
            <span className="block text-xs text-[var(--tool-ink-subtle)]">이 페이지의 페어라 이동하지 않아요.</span>
          )}
        </span>
      </label>

      {style === "card" && (
        <>
          <PairCardDesignField value={config.cardDesign} onChange={(cardDesign) => set({ cardDesign })} />
          {design === "default" ? (
            <>
              <ImageDisplayFields
                value={config}
                onChange={(patch) => set(patch)}
                hiddenLabel="커버 사진 숨기기"
                defaultHidden={false}
              />
              {!(config.imageHidden ?? false) && (
                <MediaLayoutField value={config.mediaLayout} onChange={(mediaLayout) => set({ mediaLayout })} />
              )}
              <WidgetChromeFields value={config} onChange={(patch) => set(patch)} />
            </>
          ) : (
            designUsesPhoto(design) && (
              <ImageDisplayFields
                value={config}
                onChange={(patch) => set(patch)}
                hiddenLabel="사진 숨기기 (숨기면 이니셜 무늬)"
                defaultHidden={false}
              />
            )
          )}
        </>
      )}

      {style !== "card" && style !== "duo" && (
        <PairInfoAppearanceFields
          config={{ ...config, layout: style }}
          onChange={(next) => {
            const { layout: _layout, ...rest } = next;
            void _layout;
            onChange({ ...config, ...rest });
          }}
        />
      )}

      {style === "duo" && (
        <>
          <InfoFieldToggles
            hidden={config.hideFields ?? []}
            fields={DUO_FIELDS}
            onChange={(hideFields) => set({ hideFields })}
          />
          <CharacterFields
            title={`유저 캐릭터 · ${pair?.userCharacter ?? ""}`}
            value={config.user}
            onChange={(user) => set({ user })}
          />
          <CharacterFields
            title={`상대 캐릭터 · ${pair?.partnerCharacter ?? ""}`}
            value={config.partner}
            onChange={(partner) => set({ partner })}
          />
        </>
      )}
    </div>
  );
}
