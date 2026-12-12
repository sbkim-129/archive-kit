import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { PairSelectField, WidgetChromeFields } from "./fields";
import { WidgetImageField } from "./ImageFields";
import { STAT_LABELS } from "../StatsWidget";
import type { StatKind, StatsConfig } from "../StatsWidget";
import { ChoiceButton, Field, Hint } from "@/components/tool";

const ALL_STATS: StatKind[] = ["pairCount", "postCount", "daysTogether"];

export function StatsConfigForm({ config, data, onChange }: WidgetConfigFormProps<StatsConfig>) {
  const hidden = config.hideStats ?? [];

  function toggleStat(kind: StatKind) {
    const next = hidden.includes(kind) ? hidden.filter((k) => k !== kind) : [...hidden, kind];
    onChange({ ...config, hideStats: next.length > 0 ? next : undefined });
  }

  return (
    <div className="flex flex-col gap-4">
      <PairSelectField
        pairs={data.pairs}
        value={config.pairId ?? ""}
        emptyLabel="전체 기준"
        onChange={(pairId) => onChange({ ...config, pairId: pairId || undefined })}
      />
      <Field as="div">
        보여줄 항목
        <div className="flex flex-wrap gap-1.5">
          {ALL_STATS.map((kind) => {
            const active = !hidden.includes(kind);
            return (
              <ChoiceButton
                selected={active}
                pill
                className="px-3"
                key={kind}
                onClick={() => toggleStat(kind)}
              >
                {STAT_LABELS[kind]}
              </ChoiceButton>
            );
          })}
        </div>
      </Field>
      <Hint>
        &quot;함께한 지&quot;는 페어를 하나 골랐을 때만 나와요(비워두면 안 보여요).
      </Hint>
      <WidgetImageField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} fields={["background"]} />
    </div>
  );
}
