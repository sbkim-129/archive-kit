import { dDay } from "@/lib/date";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { CoverImg, type ImageDisplayConfig } from "./image-display";
import { pairHref } from "@/lib/pairs/slug";

export interface HomePairListConfig extends ImageDisplayConfig, WidgetChromeConfig {
  sortBy?: "default" | "name" | "startDate" | "postCount";
  /** 비우면 전체 */
  limit?: number;
}

/** 기존에 저장된 위젯(이 옵션이 없던 시절)은 지금처럼 글자만 보이게 — 새로 켜야 썸네일이 붙는다. */
export const THUMBNAIL_DEFAULT_HIDDEN = true;

export function HomePairListRender({ config, data }: WidgetRenderProps<HomePairListConfig>) {
  let pairs = data.pairs.map((pair) => ({
    ...pair,
    postCount: data.posts.filter((p) => p.pairId === pair.id).length,
  }));

  if (config.sortBy === "name") {
    pairs = [...pairs].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  } else if (config.sortBy === "startDate") {
    pairs = [...pairs].sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""));
  } else if (config.sortBy === "postCount") {
    pairs = [...pairs].sort((a, b) => b.postCount - a.postCount);
  }

  if (config.limit) pairs = pairs.slice(0, config.limit);

  return (
    <div
      className={widgetCardClassName("no-scrollbar flex h-full w-full flex-col gap-5 overflow-y-auto px-4 py-3.5", config)}
      style={widgetCardStyle(config)}
    >
      {!config.hideLabel && (
        <div className="flex items-baseline justify-between border-b pb-3" style={{ borderColor: "var(--pa-line)" }}>
          <span className="text-sm">페어</span>
          <span className="text-[13px]" style={{ color: "var(--pa-ink-faint)" }}>
            {pairs.length}개
          </span>
        </div>
      )}
      <div className="flex flex-col">
        {pairs.length === 0 && (
          <p className="py-6 text-sm" style={{ color: "var(--pa-ink-faint)" }}>
            아직 등록된 페어가 없어요.
          </p>
        )}
        {pairs.map((pair) => {
          const days = dDay(pair.startDate);
          return (
            <a
              key={pair.id}
              href={pairHref(pair)}
              className="flex items-center gap-4 border-b py-4 no-underline"
              style={{ borderColor: "#F2F0EC", color: "var(--pa-ink)" }}
            >
              <CoverImg
                path={pair.coverPath}
                config={config}
                defaultHidden={THUMBNAIL_DEFAULT_HIDDEN}
                className="h-10 w-10 shrink-0 rounded-full"
              />
              <span className="w-[200px] truncate text-[15px]">{pair.name}</span>
              {pair.status && (
                <span
                  className="shrink-0 rounded-full border px-2 py-0.5 text-[10px]"
                  style={{ borderColor: "var(--pa-line)", color: "var(--pa-ink-faint)" }}
                >
                  {pair.status}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-[13px]" style={{ color: "var(--pa-ink-muted)" }}>
                {pair.userCharacter} · {pair.partnerCharacter}
              </span>
              <span className="w-[90px] shrink-0 whitespace-nowrap text-[13px]" style={{ color: "var(--pa-ink-faint)" }}>
                {days !== null ? `D+${days}` : ""}
              </span>
              <span className="w-16 shrink-0 whitespace-nowrap text-[13px]" style={{ color: "var(--pa-ink-faint)" }}>
                {pair.postCount}개
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
