import { dDay } from "@/lib/date";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetPlaceholder, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { CoverImg, type WidgetImageConfig } from "./image-display";

export type StatKind = "pairCount" | "postCount" | "daysTogether";

export const STAT_LABELS: Record<StatKind, string> = {
  pairCount: "페어",
  postCount: "기록",
  daysTogether: "함께한 지",
};

export interface StatsConfig extends WidgetImageConfig, WidgetChromeConfig {
  /** 비우면 이 위젯이 놓인 페어 페이지의 페어(있으면), 아니면 전체를 기준으로 센다. */
  pairId?: string;
  /** 안 보이게 할 항목. 비우면 계산되는 항목 전부 보여준다. */
  hideStats?: StatKind[];
}

export function StatsRender({ config, data }: WidgetRenderProps<StatsConfig>) {
  const scopedPairId = config.pairId || data.currentPairId;
  const pair = data.pairs.find((p) => p.id === scopedPairId);
  const posts = scopedPairId ? data.posts.filter((p) => p.pairId === scopedPairId) : data.posts;
  const days = pair ? dDay(pair.startDate) : null;
  const hidden = new Set(config.hideStats ?? []);

  const tiles: { kind: StatKind; value: string }[] = [];
  if (!hidden.has("pairCount")) tiles.push({ kind: "pairCount", value: `${data.pairs.length}쌍` });
  if (!hidden.has("postCount")) tiles.push({ kind: "postCount", value: `${posts.length}개` });
  if (!hidden.has("daysTogether") && days !== null) tiles.push({ kind: "daysTogether", value: `${days}일` });

  if (tiles.length === 0) {
    if (!data.admin) return null;
    return <WidgetPlaceholder text="보여줄 통계가 없어요" />;
  }

  return (
    <div className={widgetCardClassName("flex h-full w-full flex-col border", config)} style={widgetCardStyle(config)}>
      <CoverImg path={config.imagePath ?? null} config={config} className="h-14 w-full shrink-0" />
      <div className="flex flex-1 items-stretch">
        {tiles.map((t, i) => (
          <div
            key={t.kind}
            className="flex flex-1 flex-col items-center justify-center gap-1 px-2"
            style={i > 0 ? { borderLeft: "1px solid var(--pa-line)" } : undefined}
          >
            <span className="text-2xl font-semibold" style={{ fontFamily: "var(--font-heading)" }}>
              {t.value}
            </span>
            <span className="text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
              {STAT_LABELS[t.kind]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
