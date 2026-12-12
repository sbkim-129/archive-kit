import { dDay } from "@/lib/date";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { WidgetPlaceholder, type MediaLayoutConfig, type WidgetChromeConfig } from "./shared";
import { entryImageSrc, type ImageEntryLike } from "./image-display";
import { PairCardDesignView, type PairCardDesignConfig } from "./PairCardDesigns";
import { PairCoverCard, PairPageLink } from "./pair-card";
import { PairInfoBody, type Pair, type PairInfoConfig, type PairInfoLayout } from "./pair-info";

/**
 * 페어 프로필 — 페어 바로가기·페어 정보·프로필 세 위젯을 하나로 합친 것.
 * "어떤 페어"(이 페이지의 페어 / 고른 페어) → "모양"(카드·표·2단·가운데 소개·타일·시트·두 사람) →
 * "누르면 페어 페이지로 이동" 켜고 끄기를 한곳에서 정한다. 예전 위젯으로 저장된 것은 읽을 때 이 위젯으로 바뀐다(lib/widgets/legacy.ts).
 */

/** 카드(사진 카드·명함·티켓 등) + 페어 정보의 다섯 모양 + 두 사람. */
export type PairProfileStyle = "card" | PairInfoLayout | "duo";

export interface CharacterProfile extends ImageEntryLike {
  /** 한 줄 소개. */
  intro?: string;
}

export interface PairProfileConfig
  extends Omit<PairInfoConfig, "layout">, MediaLayoutConfig, WidgetChromeConfig, PairCardDesignConfig {
  /** 비우면 이 페이지의 페어(페어·글 페이지). 홈에서는 골라야 한다. */
  pairId?: string;
  style?: PairProfileStyle;
  /** 누르면 그 페어 페이지로 이동. 비우면 켜짐. 이 페이지의 페어면 이동할 곳이 없어서 무시한다. */
  link?: boolean;
  /** "두 사람" 모양에서 쓰는 캐릭터별 사진·소개. */
  user?: CharacterProfile;
  partner?: CharacterProfile;
}

/** 모양마다 사진이 처음부터 보이는지. 모양을 바꾸면 사진 보이기 설정을 비워서 이 기본값을 따르게 한다. */
function photoShownByDefault(style: PairProfileStyle) {
  return style === "card" || style === "split";
}

export function resolvePair(config: PairProfileConfig, data: WidgetRenderProps<PairProfileConfig>["data"]) {
  return data.pairs.find((p) => p.id === (config.pairId || data.currentPairId));
}

/** 캐릭터 사진(없으면 이름 첫 글자를 포인트 색 동그라미에). */
function CharacterAvatar({ name, profile }: { name: string; profile?: CharacterProfile }) {
  const src = profile ? entryImageSrc(profile) : null;
  const size = "clamp(48px, 30cqmin, 120px)";
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <div
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: "var(--pa-accent-soft)",
        color: "var(--pa-accent)",
        fontFamily: "var(--font-heading)",
        fontSize: "clamp(18px, 12cqmin, 44px)",
      }}
    >
      {name.trim().charAt(0) || "?"}
    </div>
  );
}

function CharacterColumn({ name, profile }: { name: string; profile?: CharacterProfile }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
      <CharacterAvatar name={name} profile={profile} />
      <span
        className="max-w-full truncate"
        style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(15px, 7cqmin, 26px)" }}
      >
        {name}
      </span>
      {profile?.intro && (
        <p className="m-0 line-clamp-3 text-xs leading-relaxed" style={{ color: "var(--pa-ink-muted)" }}>
          {profile.intro}
        </p>
      )}
    </div>
  );
}

/** 두 사람: 캐릭터마다 사진·이름·한 줄 소개, 가운데 ♡와 D+, 아래에 관계·키워드 등. 좁으면 세로로 쌓는다. */
function DuoProfile({ pair, config, postCount }: { pair: Pair; config: PairProfileConfig; postCount: number }) {
  const hidden = new Set(config.hideFields ?? []);
  const days = dDay(pair.startDate);
  const footer = [
    !hidden.has("status") && pair.status,
    !hidden.has("postCount") && `기록 ${postCount}개`,
    !hidden.has("startDate") && pair.startDate && `${pair.startDate}부터`,
  ].filter(Boolean);
  return (
    // 넘치면 스크롤 — 가운데 정렬은 min-h-full 안쪽에서 해야 넘칠 때 위쪽이 잘리지 않는다.
    <div className="@container h-full w-full overflow-y-auto">
      <div className="flex min-h-full w-full flex-col items-center justify-center gap-4 p-2">
        {/* 아주 좁을 때(240px 미만)만 세로로 쌓고, 보통은 두 사람을 나란히 둔다(사진·글자가 상자 크기에 맞춰 줄어든다). */}
        <div className="flex w-full flex-col items-center gap-3 @min-[15rem]:flex-row @min-[15rem]:items-start">
          <CharacterColumn name={pair.userCharacter} profile={config.user} />
          <div className="flex shrink-0 flex-col items-center self-center" style={{ color: "var(--pa-accent)" }}>
            <span style={{ fontSize: "clamp(18px, 9cqmin, 36px)", lineHeight: 1 }}>♡</span>
            {!hidden.has("startDate") && days !== null && <span className="mt-1 font-mono text-xs">D+{days}</span>}
          </div>
          <CharacterColumn name={pair.partnerCharacter} profile={config.partner} />
        </div>
        {!hidden.has("relationship") && pair.relationship && (
          <div className="flex w-full items-center gap-3 text-sm" style={{ color: "var(--pa-ink-muted)" }}>
            <span className="flex-1" style={{ borderTop: "1px solid var(--pa-line)" }} />
            <span className="max-w-[70%] truncate">{pair.relationship}</span>
            <span className="flex-1" style={{ borderTop: "1px solid var(--pa-line)" }} />
          </div>
        )}
        {!hidden.has("keywords") && pair.keywords.length > 0 && (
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
        {footer.length > 0 && (
          <span className="text-xs" style={{ color: "var(--pa-ink-faint)" }}>
            {footer.join(" · ")}
          </span>
        )}
      </div>
    </div>
  );
}

export function PairProfileRender({ config, data }: WidgetRenderProps<PairProfileConfig>) {
  const pair = resolvePair(config, data);
  if (!pair) return <WidgetPlaceholder text={data.currentPairId ? "페어를 찾을 수 없어요" : "페어를 선택하세요"} />;

  const style = config.style ?? "card";
  // 모양마다 사진 기본값이 달라서, 안 정했으면 여기서 채워 넘긴다(안쪽 모양들은 각자 다른 기본값을 쓴다).
  const shown: PairProfileConfig = { ...config, imageHidden: config.imageHidden ?? !photoShownByDefault(style) };
  const postCount = data.posts.filter((p) => p.pairId === pair.id).length;

  let body: React.ReactNode;
  if (style === "card") {
    body =
      shown.cardDesign && shown.cardDesign !== "default" ? (
        <PairCardDesignView pair={pair} design={shown.cardDesign} config={shown} caption={pair.name} />
      ) : (
        <PairCoverCard pair={pair} config={shown} label="페어 프로필" />
      );
  } else if (style === "duo") {
    body = <DuoProfile pair={pair} config={shown} postCount={postCount} />;
  } else {
    body = <PairInfoBody pair={pair} postCount={postCount} config={{ ...shown, layout: style }} />;
  }

  const linked = (config.link ?? true) && pair.id !== data.currentPairId;
  return linked ? <PairPageLink pair={pair}>{body}</PairPageLink> : body;
}
