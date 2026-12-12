import type { ApiColor } from "@notionhq/client";
import type { CSSProperties } from "react";

/**
 * 노션 색 이름 -> CSS 변수. 테마 시스템(DEV-SPEC 5장)이 생기면 이 변수들을
 * 테마별 값으로 덮어쓰는 방식으로 확장한다. 렌더러 코드는 안 바뀐다.
 */
const COLOR_VAR: Record<Exclude<ApiColor, "default">, string> = {
  gray: "var(--notion-gray)",
  brown: "var(--notion-brown)",
  orange: "var(--notion-orange)",
  yellow: "var(--notion-yellow)",
  green: "var(--notion-green)",
  blue: "var(--notion-blue)",
  purple: "var(--notion-purple)",
  pink: "var(--notion-pink)",
  red: "var(--notion-red)",
  default_background: "var(--pa-line)",
  gray_background: "var(--notion-gray-bg)",
  brown_background: "var(--notion-brown-bg)",
  orange_background: "var(--notion-orange-bg)",
  yellow_background: "var(--notion-yellow-bg)",
  green_background: "var(--notion-green-bg)",
  blue_background: "var(--notion-blue-bg)",
  purple_background: "var(--notion-purple-bg)",
  pink_background: "var(--notion-pink-bg)",
  red_background: "var(--notion-red-bg)",
};

export function colorStyle(color: ApiColor | undefined): CSSProperties {
  if (!color || color === "default") return {};
  const value = COLOR_VAR[color];
  return color.endsWith("_background") ? { backgroundColor: value } : { color: value };
}
