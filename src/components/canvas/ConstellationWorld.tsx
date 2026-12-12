import type { ReactNode } from "react";
import type { ConstellationGroup, ConstellationSetting } from "@/lib/layout/types";
import { GROUP_LABEL_OFFSET, constellationSize, groupStar } from "@/lib/layout/constellation";

/**
 * 별자리 캔버스의 판 — 우주 배경·별 무늬·그룹 사이 별자리 선·그룹 이름표와 그룹 자리. 방문자 화면과 편집 화면이 같이 쓰고,
 * 그룹 안을 어떻게 그릴지는 renderGroup이 정한다. 자유 배치 판 안에 깔려서 위젯이 그 위에 올라간다.
 */
export function ConstellationWorld({
  setting,
  groups,
  renderGroup,
  renderLabelExtra,
}: {
  setting: ConstellationSetting;
  groups: ConstellationGroup[];
  renderGroup: (group: ConstellationGroup) => ReactNode;
  /** 편집 화면: 이름표 옆 끌기 손잡이 등. */
  renderLabelExtra?: (group: ConstellationGroup) => ReactNode;
}) {
  const { width, height } = constellationSize(setting);
  const space = setting.space ?? true;
  const ink = space ? "rgba(235,240,255,0.92)" : "var(--pa-ink)";
  const lineColor = space ? "rgba(200,215,255,0.45)" : "color-mix(in srgb, var(--pa-ink) 30%, transparent)";
  const stars = groups.map(groupStar);

  return (
    <div
      className="pa-constellation-world relative"
      data-space={space ? "" : undefined}
      style={{
        width,
        height,
        ...(space
          ? { background: "radial-gradient(ellipse at 30% 20%, #26306b 0%, #111735 48%, #070a1c 100%)" }
          : null),
      }}
    >
      {(setting.stars ?? true) && (
        <div aria-hidden className="pa-constellation-stars pointer-events-none absolute inset-0" />
      )}
      {(setting.lines ?? true) && stars.length > 0 && (
        <svg
          aria-hidden
          className="pa-constellation-lines pointer-events-none absolute inset-0"
          width={width}
          height={height}
        >
          {stars.length > 1 && (
            <polyline
              points={stars.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke={lineColor}
              strokeWidth={1.5}
              strokeDasharray="2 6"
              strokeLinecap="round"
            />
          )}
          {stars.map((p, i) => (
            <g key={groups[i].id}>
              <circle cx={p.x} cy={p.y} r={9} fill={space ? "rgba(190,210,255,0.18)" : "transparent"} />
              <circle cx={p.x} cy={p.y} r={3.2} fill={space ? "#fff" : "var(--pa-accent)"} />
            </g>
          ))}
        </svg>
      )}
      {groups.map((group) => (
        <div
          key={group.id}
          className="pa-constellation-group absolute"
          data-group={group.id}
          style={{ left: group.x, top: group.y - GROUP_LABEL_OFFSET }}
        >
          <div className="pa-constellation-label flex items-center gap-2 pl-5" style={{ height: GROUP_LABEL_OFFSET }}>
            <span
              className="text-sm tracking-wide whitespace-nowrap"
              style={{ color: ink, fontFamily: "var(--font-heading)" }}
            >
              {group.label}
            </span>
            {renderLabelExtra?.(group)}
          </div>
          {renderGroup(group)}
        </div>
      ))}
    </div>
  );
}

/** 그룹 안 위젯들을 정해진 간격으로 줄 맞춰 놓는 격자(위젯은 각자 크기 그대로). */
export function GroupGrid({ group, children }: { group: ConstellationGroup; children: ReactNode }) {
  return (
    <div
      className="pa-constellation-items grid items-start"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, group.columns)}, max-content)`, gap: group.gap }}
    >
      {children}
    </div>
  );
}
