import type { SyncedPair } from "@/lib/notion/types";
import { WidgetLabel, widgetCardClassName, widgetCardStyle, type MediaLayoutConfig, type WidgetChromeConfig } from "./shared";
import { CoverImg, type ImageDisplayConfig } from "./image-display";
import { pairHref } from "@/lib/pairs/slug";

/** 사진 보이기를 안 정했을 때: 숨김. (페어 프로필은 모양에 맞는 값을 채워서 넘긴다.) */
const THUMBNAIL_DEFAULT_HIDDEN = true;

/** 위젯 이름 칸에 쓰는 글자(안 넘겼을 때). */
const LINK_LABEL = "페어 프로필";

/**
 * 페어 카드의 모습(링크 없이) — "페어 프로필" 위젯의 카드 모양. 누르면 이동할지는 바깥에서 PairPageLink로 감싸서 정한다.
 * (예전 "페어 바로가기" 위젯의 카드였다.)
 */
export function PairCoverCard({
  pair,
  config,
  label = LINK_LABEL,
  thumbnailDefaultHidden = THUMBNAIL_DEFAULT_HIDDEN,
}: {
  pair: SyncedPair;
  config: ImageDisplayConfig & MediaLayoutConfig & WidgetChromeConfig;
  label?: string;
  thumbnailDefaultHidden?: boolean;
}) {
  const hasImage = Boolean(pair.coverPath) && !(config.imageHidden ?? thumbnailDefaultHidden);
  const layout = hasImage ? (config.mediaLayout ?? "side") : "side";

  if (layout === "background") {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-end overflow-hidden border"
        style={{ ...widgetCardStyle(config), color: "#fff" }}
      >
        <CoverImg
          path={pair.coverPath}
          config={config}
          defaultHidden={thumbnailDefaultHidden}
          className="absolute inset-0 h-full w-full"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0.1) 65%)" }}
        />
        <div className="relative z-10 flex flex-col gap-1 p-3">
          {!config.hideLabel && (
            <span className="text-[11px] tracking-wide" style={{ color: "rgba(255,255,255,0.75)" }}>
              {label}
            </span>
          )}
          <span className="truncate text-base">{pair.name}</span>
          <span className="truncate text-xs" style={{ color: "rgba(255,255,255,0.75)" }}>
            {pair.userCharacter} · {pair.partnerCharacter}
          </span>
        </div>
      </div>
    );
  }

  const isTop = layout === "top";
  return (
    <div
      className={widgetCardClassName(
        `flex h-full w-full ${isTop ? "flex-col" : "items-center"} gap-3 border px-4 py-3`,
        config,
      )}
      style={{ ...widgetCardStyle(config), color: "var(--pa-ink)" }}
    >
      <CoverImg
        path={pair.coverPath}
        config={config}
        defaultHidden={thumbnailDefaultHidden}
        className={isTop ? "h-16 w-full shrink-0 rounded-md" : "h-12 w-12 shrink-0 rounded-md"}
      />
      <div className="flex min-w-0 flex-col justify-center gap-1.5">
        <WidgetLabel config={config}>{label}</WidgetLabel>
        <span className="truncate text-base">{pair.name}</span>
        <span className="truncate text-xs" style={{ color: "var(--pa-ink-muted)" }}>
          {pair.userCharacter} · {pair.partnerCharacter}
        </span>
      </div>
    </div>
  );
}

/** 페어 페이지로 가는 링크. 안쪽 카드가 상자를 꽉 채운다. */
export function PairPageLink({ pair, children }: { pair: { id: string; slug?: string }; children: React.ReactNode }) {
  return (
    <a href={pairHref(pair)} className="block h-full w-full no-underline" style={{ color: "inherit" }}>
      {children}
    </a>
  );
}

