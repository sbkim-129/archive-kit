import { dDay } from "@/lib/date";
import type { SyncedPair } from "@/lib/notion/types";

import { CoverImg, type ImageDisplayConfig } from "./image-display";

export type InfoField = "character" | "relationship" | "startDate" | "status" | "keywords" | "postCount";

export const FIELD_LABELS: Record<InfoField, string> = {
  character: "캐릭터",
  relationship: "관계",
  startDate: "시작일",
  status: "상태",
  keywords: "키워드",
  postCount: "기록 개수",
};

/** 표(원래 모양) / 2단(사진+정보) / 가운데 정렬 소개 / 항목 타일 / 프로필 시트. 비우면 표. */
export type PairInfoLayout = "table" | "split" | "hero" | "tiles" | "sheet";

export interface PairInfoConfig extends ImageDisplayConfig {
  layout?: PairInfoLayout;
  /** 비우면 이 위젯이 놓인 페어 페이지의 페어를 따른다. */
  pairId?: string;
  /** 안 보이게 할 항목. 비우면 전부 보여준다. */
  hideFields?: InfoField[];
  /** 배너 이미지 높이(px). 비우면 128px. */
  bannerHeight?: number;
}

export const DEFAULT_BANNER_HEIGHT = 128;

/** 새로 놓을 때: 거의 매번 숨기던 "상태" 칸은 숨긴 채로 시작한다(설정에서 다시 켤 수 있다). */

/** 기존에 저장된 위젯(이 옵션이 없던 시절)은 지금처럼 배너 없이 보이게 — 새로 켜야 붙는다. */
export const BANNER_DEFAULT_HIDDEN = true;

/** 사진이 기본으로 보이는지: 2단은 사진이 레이아웃의 절반이라 기본으로 보이고, 나머지는 켜야 보인다. */
export function photoDefaultHidden(layout: PairInfoLayout) {
  return layout !== "split";
}

export type Pair = SyncedPair;

interface InfoItem {
  field: InfoField;
  label: string;
  value: string;
  /** 타일 등에서 값 아래 작게 붙는 보조 글(시작일의 D+ 등). */
  sub?: string;
}

/** 켜 둔 항목만, 보여줄 글자로 바꿔 둔다. 레이아웃들이 같은 목록을 각자 모양으로 그린다. */
function infoItems(pair: Pair, postCount: number, hidden: Set<InfoField>): InfoItem[] {
  const days = dDay(pair.startDate);
  const items: InfoItem[] = [
    { field: "character", label: FIELD_LABELS.character, value: `${pair.userCharacter} · ${pair.partnerCharacter}` },
    { field: "relationship", label: FIELD_LABELS.relationship, value: pair.relationship || "-" },
    {
      field: "startDate",
      label: FIELD_LABELS.startDate,
      value: pair.startDate ?? "-",
      sub: days !== null ? `D+${days}` : undefined,
    },
    { field: "status", label: FIELD_LABELS.status, value: pair.status ?? "-" },
    {
      field: "keywords",
      label: FIELD_LABELS.keywords,
      value: pair.keywords.length > 0 ? pair.keywords.join(" · ") : "-",
    },
    { field: "postCount", label: FIELD_LABELS.postCount, value: `${postCount}개` },
  ];
  return items.filter((item) => !hidden.has(item.field));
}

function Banner({ pair, config }: { pair: Pair; config: PairInfoConfig }) {
  return (
    <CoverImg
      path={pair.coverPath}
      config={config}
      defaultHidden={BANNER_DEFAULT_HIDDEN}
      className="w-full shrink-0"
      style={{ height: config.bannerHeight ?? DEFAULT_BANNER_HEIGHT, borderRadius: "var(--pa-radius)" }}
    />
  );
}

function PairName({ pair, size = 34, center }: { pair: Pair; size?: number; center?: boolean }) {
  return (
    <h1
      className={`m-0 font-normal ${center ? "text-center" : ""}`}
      style={{ fontFamily: "var(--font-heading)", fontSize: size, lineHeight: 1.2 }}
    >
      {pair.name}
    </h1>
  );
}

/**
 * 2단: 왼쪽에 사진(없으면 테마 색 무늬), 오른쪽에 이름과 항목.
 * 위젯이 좁으면(모바일 한 칸 등, 448px 미만) 사진을 위로 올려 세로로 쌓는다(컨테이너 쿼리 @md).
 */
function SplitLayout({ pair, config, items }: { pair: Pair; config: PairInfoConfig; items: InfoItem[] }) {
  const photoShown = Boolean(pair.coverPath) && !(config.imageHidden ?? photoDefaultHidden("split"));
  return (
    <div className="@container h-full w-full">
      <div className="flex h-full w-full flex-col gap-4 overflow-hidden @md:flex-row @md:gap-8">
        <div
          className="h-2/5 w-full shrink-0 overflow-hidden @md:h-full @md:w-[38%]"
          style={{ borderRadius: "var(--pa-radius)" }}
        >
          {photoShown ? (
            <CoverImg path={pair.coverPath} config={config} className="h-full w-full" />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background:
                  "linear-gradient(135deg, var(--pa-accent-filled), color-mix(in srgb, var(--pa-accent-filled) 40%, #fff))",
              }}
            />
          )}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-6 overflow-y-auto @md:justify-center">
          <PairName pair={pair} />
          <div className="flex flex-col gap-3 text-sm">
            {items.map((item) => (
              <Row key={item.field} label={item.label}>
                {item.value} {item.sub && `· ${item.sub}`}
              </Row>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 가운데 정렬 소개: 큰 이름, 한 줄 소개, 키워드는 태그 모양. */
function HeroLayout({ pair, config, items }: { pair: Pair; config: PairInfoConfig; items: InfoItem[] }) {
  const byField = new Map(items.map((item) => [item.field, item]));
  const line = [byField.get("relationship")?.value, byField.get("startDate")?.sub].filter(Boolean).join(" · ");
  const footer = [byField.get("status")?.value, byField.get("postCount") && `기록 ${byField.get("postCount")!.value}`]
    .filter((v) => v && v !== "-")
    .join(" · ");
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 overflow-y-auto text-center">
      <CoverImg
        path={pair.coverPath}
        config={config}
        defaultHidden={photoDefaultHidden("hero")}
        className="h-20 w-20 shrink-0 rounded-full"
      />
      <PairName pair={pair} size={40} center />
      {byField.has("character") && (
        <span className="text-base" style={{ color: "var(--pa-ink-muted)" }}>
          {pair.userCharacter} &amp; {pair.partnerCharacter}
        </span>
      )}
      {line && <span className="text-sm">{line}</span>}
      {byField.has("keywords") && pair.keywords.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {pair.keywords.map((keyword) => (
            <span
              key={keyword}
              className="rounded-full px-3 py-1 text-xs"
              style={{ border: "1px solid var(--pa-line)", color: "var(--pa-ink-muted)" }}
            >
              {keyword}
            </span>
          ))}
        </div>
      )}
      {footer && (
        <span className="text-xs" style={{ color: "var(--pa-ink-faint)" }}>
          {footer}
        </span>
      )}
    </div>
  );
}

/** 항목 타일: 항목마다 작은 카드로 나눠 격자로. 키워드는 한 줄을 통째로 쓴다(좁아도 넘치지 않게). */
function TilesLayout({ pair, config, items }: { pair: Pair; config: PairInfoConfig; items: InfoItem[] }) {
  return (
    <div className="flex h-full w-full flex-col gap-5 overflow-y-auto">
      <Banner pair={pair} config={config} />
      <PairName pair={pair} size={30} />
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
        {items.map((item) => (
          <div
            key={item.field}
            className="flex flex-col gap-1 px-4 py-3"
            style={{
              gridColumn: item.field === "keywords" ? "1 / -1" : undefined,
              background: "var(--pa-card, var(--pa-paper))",
              border: "1px solid var(--pa-line)",
              borderRadius: "var(--pa-radius)",
            }}
          >
            <span className="text-xs" style={{ color: "var(--pa-ink-faint)" }}>
              {item.field === "startDate" && item.sub ? "함께한 날" : item.label}
            </span>
            <span className="truncate text-lg">{item.field === "startDate" && item.sub ? item.sub : item.value}</span>
            {item.field === "startDate" && item.sub && (
              <span className="text-xs" style={{ color: "var(--pa-ink-muted)" }}>
                {item.value}부터
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** 프로필 시트: 캐릭터 시트처럼 "항목 ······ 값"을 점선으로 잇는다. */
function SheetLayout({ pair, config, items }: { pair: Pair; config: PairInfoConfig; items: InfoItem[] }) {
  return (
    <div className="flex h-full w-full flex-col gap-5 overflow-y-auto">
      <Banner pair={pair} config={config} />
      <div className="flex items-center gap-3 text-xs" style={{ color: "var(--pa-accent)", letterSpacing: "0.3em" }}>
        <span className="h-px w-8" style={{ background: "currentColor" }} />
        PROFILE
        <span className="h-px w-8" style={{ background: "currentColor" }} />
      </div>
      <PairName pair={pair} size={30} />
      <div className="flex flex-col gap-2.5 text-sm">
        {items.map((item) => (
          <div key={item.field} className="flex items-baseline gap-2">
            <span className="shrink-0" style={{ color: "var(--pa-ink-muted)" }}>
              {item.label}
            </span>
            <span
              className="min-w-6 flex-1 translate-y-[-3px] border-b border-dotted"
              style={{ borderColor: "var(--pa-ink-faint)" }}
            />
            <span className="max-w-[65%] truncate text-right">
              {item.value} {item.sub && `· ${item.sub}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-5">
      <span className="w-[76px] shrink-0" style={{ color: "var(--pa-ink-faint)" }}>
        {label}
      </span>
      <span>{children}</span>
    </div>
  );
}

/** 페어 정보의 모양(표·2단·가운데 소개·타일·시트) — "페어 프로필" 위젯이 쓴다. (예전 "페어 정보" 위젯의 본문이었다.) */
export function PairInfoBody({ pair, postCount, config }: { pair: Pair; postCount: number; config: PairInfoConfig }) {
  const days = dDay(pair.startDate);
  const hidden = new Set(config.hideFields ?? []);
  const layout = config.layout ?? "table";

  if (layout !== "table") {
    const items = infoItems(pair, postCount, hidden);
    if (layout === "split") return <SplitLayout pair={pair} config={config} items={items} />;
    if (layout === "hero") return <HeroLayout pair={pair} config={config} items={items} />;
    if (layout === "tiles") return <TilesLayout pair={pair} config={config} items={items} />;
    return <SheetLayout pair={pair} config={config} items={items} />;
  }

  return (
    // 항목을 많이 켜두면 고정 높이를 넘을 수 있다. 예전엔 스크롤바를 숨겨서 글자가 아래쪽이
    // 잘린 채 보이는 버그가 있었다 — 넘칠 땐 스크롤바가 실제로 보이게 둔다.
    <div className="flex h-full w-full flex-col gap-7 overflow-y-auto">
      <CoverImg
        path={pair.coverPath}
        config={config}
        defaultHidden={BANNER_DEFAULT_HIDDEN}
        className="w-full shrink-0"
        style={{ height: config.bannerHeight ?? DEFAULT_BANNER_HEIGHT, borderRadius: "var(--pa-radius)" }}
      />
      <h1 className="m-0 text-[34px] font-normal" style={{ fontFamily: "var(--font-heading)" }}>
        {pair.name}
      </h1>
      <div className="flex flex-col gap-3 text-sm">
        {!hidden.has("character") && (
          <Row label={FIELD_LABELS.character}>
            {pair.userCharacter} · {pair.partnerCharacter}
          </Row>
        )}
        {!hidden.has("relationship") && <Row label={FIELD_LABELS.relationship}>{pair.relationship || "-"}</Row>}
        {!hidden.has("startDate") && (
          <Row label={FIELD_LABELS.startDate}>
            {pair.startDate ?? "-"} {days !== null && `· D+${days}`}
          </Row>
        )}
        {!hidden.has("status") && <Row label={FIELD_LABELS.status}>{pair.status ?? "-"}</Row>}
        {!hidden.has("keywords") && (
          <Row label={FIELD_LABELS.keywords}>{pair.keywords.length > 0 ? pair.keywords.join(" · ") : "-"}</Row>
        )}
        {!hidden.has("postCount") && <Row label={FIELD_LABELS.postCount}>{postCount}개</Row>}
      </div>
    </div>
  );
}
