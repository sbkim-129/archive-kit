import { dDay } from "@/lib/date";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetPlaceholder, type WidgetChromeConfig } from "./shared";
import { EditableText } from "./EditableText";
import { CoverImg, type ImageDisplayConfig } from "./image-display";

export interface DdayConfig extends ImageDisplayConfig, WidgetChromeConfig {
  pairId: string;
  /** 비우면 "D-DAY" */
  label?: string;
  /** 라벨 글자 크기(px). 비우면 11px. */
  labelFontSize?: number;
}

export const DDAY_DEFAULT_LABEL_SIZE = 11;

/** 기존에 저장된 위젯(이 옵션이 없던 시절)은 지금처럼 글자만 보이게 — 새로 켜야 사진이 붙는다. */
export const AVATAR_DEFAULT_HIDDEN = true;

export function DdayRender({ config, data, onConfigChange }: WidgetRenderProps<DdayConfig>) {
  const pair = data.pairs.find((p) => p.id === config.pairId);
  if (!pair) return <WidgetPlaceholder text="페어를 선택하세요" />;

  const days = dDay(pair.startDate);

  return (
    <div
      className="relative flex h-full w-full flex-col justify-center gap-1.5 px-4 py-3"
      style={
        config.hideBackground
          ? { color: "var(--pa-ink)" }
          : {
              backgroundColor: "var(--pa-accent-filled)",
              borderRadius: "var(--pa-radius)",
              boxShadow: "var(--pa-shadow)",
              color: "var(--pa-button-ink, #fff)",
            }
      }
    >
      <CoverImg
        path={pair.coverPath}
        config={config}
        defaultHidden={AVATAR_DEFAULT_HIDDEN}
        className="absolute top-3 right-3 h-9 w-9 rounded-full"
        style={{ boxShadow: "0 0 0 2px rgba(255,255,255,0.5)" }}
      />
      {!config.hideLabel && (
        <span
          className="tracking-wide opacity-85"
          style={{ fontSize: config.labelFontSize ?? DDAY_DEFAULT_LABEL_SIZE }}
        >
          <EditableText
            value={config.label ?? ""}
            placeholder="D-DAY"
            onCommit={onConfigChange ? (label) => onConfigChange({ label }) : undefined}
          />
        </span>
      )}
      <span className="text-3xl font-semibold leading-none" style={{ fontFamily: "var(--font-heading)" }}>
        {days !== null ? `D+${days}` : "-"}
      </span>
      <span className="text-xs opacity-90">{pair.name}</span>
    </div>
  );
}
