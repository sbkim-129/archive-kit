import { SKIN_CSS_MAX_LENGTH } from "@/lib/skin/sanitize";
import { LEGACY_WIDGET_TYPES, upgradeLegacyWidgets } from "@/lib/widgets/legacy";
import { PAGE_TYPES, WIDGET_TYPES, type LayoutDocument, type LayoutItem } from "./types";

/**
 * 꾸미기 문서(LayoutDocument)를 읽고 저장할 때 거치는 입구(리팩토링 R1).
 * - 읽을 때: normalizeLayoutDocument — 빠진 칸을 채우고, 옛 모양을 지금 모양으로 바꾼다.
 * - 저장할 때: validateLayoutDocument — 편집기 버그 등으로 이상한 모양이 저장되지 않게 막고, 옛 위젯을 새 위젯으로 바꾸고, 버전을 붙인다.
 *
 * 저장 모양을 바꾸는 법: LAYOUT_VERSION을 올리고, normalizeLayoutDocument에서 옛 버전(또는 version이 없는 것)을
 * 새 모양으로 바꾼다. 저장된 데이터를 한꺼번에 고쳐 쓰지 않는다(DEV-SPEC: 아무것도 지우지 않는다).
 */
/** 1: 버전 표시 시작(2026-11-09). 2: 합쳐진 옛 위젯이 없는 문서(2026-11-14, 읽을 때·저장할 때 새 위젯으로 바꾼다). */
export const LAYOUT_VERSION = 2;

/** 한 탭(또는 첫 탭)에 둘 수 있는 스티커·위젯 수. 지금 가장 많은 페이지가 17개라 넉넉하게. */
export const LAYOUT_MAX_ITEMS = 500;
/** 탭 수. */
export const LAYOUT_MAX_TABS = 30;
/** 문서 전체 크기(JSON 글자 수). 지금 가장 큰 페이지가 약 3만 3천 자. 커스텀 CSS 20만 자 + 코드 위젯 여유. */
export const LAYOUT_MAX_JSON_LENGTH = 2_000_000;

/**
 * 저장된 값을 화면에서 쓸 모양으로. 저장된 적이 한 번도 없으면(items가 아예 없으면) defaultItems()의 기본 배치를 준다.
 * 관리자가 지워서 빈 배열([])로 저장한 경우는 그대로 존중한다.
 * 합쳐진 옛 위젯(페어 바로가기·페어 정보 등)은 여기서 새 위젯으로 바꿔 넘긴다(lib/widgets/legacy.ts) — 저장된 것은 그대로다.
 */
export function normalizeLayoutDocument(
  stored: Partial<LayoutDocument> | null | undefined,
  defaultItems: () => LayoutItem[],
): LayoutDocument {
  const parsed = stored ?? {};
  return upgradeLegacyWidgets({
    theme: parsed.theme ?? {},
    items: parsed.items ?? defaultItems(),
    blockSettings: parsed.blockSettings ?? {},
    ...(parsed.pageTabs ? { pageTabs: parsed.pageTabs } : {}),
    ...(parsed.pageLayout ? { pageLayout: parsed.pageLayout } : {}),
  });
}

export type ValidateResult = { ok: true; doc: LayoutDocument } | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isOptional = (v: unknown, check: (x: unknown) => boolean) => v === undefined || v === null || check(v);
// 옛 위젯 이름도 받아 준다 — 배포 전에 열어 둔 편집 화면이 옛 위젯이 든 문서를 저장해도, 검사 뒤에 새 위젯으로 바꿔 저장한다.
const WIDGET_TYPE_SET = new Set<string>([...WIDGET_TYPES, ...LEGACY_WIDGET_TYPES]);
const PAGE_TYPE_SET = new Set<string>(PAGE_TYPES);

/** 아이템 하나의 문제(쉬운 말). 괜찮으면 null. 모르는 칸이 더 있어도 거절하지 않는다(지우지 않고 그대로 저장). */
function itemProblem(it: unknown): string | null {
  if (!isObject(it)) return "아이템 모양이 이상해요.";
  if (typeof it.id !== "string" || !it.id || it.id.length > 100) return "아이템 id가 없어요.";
  const a = it.anchor;
  const anchorOk =
    isObject(a) &&
    ((a.mode === "page" && isNum(a.xPercent) && isNum(a.yPx)) ||
      (a.mode === "block" && typeof a.blockId === "string" && isNum(a.dx) && isNum(a.dy)));
  if (!anchorOk) return `아이템(${it.id}) 위치가 이상해요.`;
  if (!isObject(it.size) || !isNum(it.size.w) || !isNum(it.size.h) || it.size.w < 0 || it.size.h < 0)
    return `아이템(${it.id}) 크기가 이상해요.`;
  if (!isNum(it.rotation) || !isNum(it.z)) return `아이템(${it.id}) 회전·겹침 순서가 이상해요.`;
  if (!isOptional(it.slot, (v) => typeof v === "string")) return `아이템(${it.id}) 칸 이름이 이상해요.`;
  if (!isOptional(it.slotOrder, isNum)) return `아이템(${it.id}) 칸 순서가 이상해요.`;
  if (!isOptional(it.mobile, isObject) || !isOptional(it.slotFit, isObject)) return `아이템(${it.id}) 설정이 이상해요.`;
  if (it.kind === "sticker") {
    if (typeof it.assetId !== "string") return `스티커(${it.id}) 이미지가 없어요.`;
  } else if (it.kind === "widget") {
    if (typeof it.widgetType !== "string" || !WIDGET_TYPE_SET.has(it.widgetType))
      return `위젯(${it.id}) 종류를 모르겠어요: ${String(it.widgetType)}`;
    if (!isObject(it.config)) return `위젯(${it.id}) 설정이 이상해요.`;
  } else {
    return `아이템(${it.id}) 종류가 이상해요.`;
  }
  return null;
}

function itemsProblem(items: unknown, where: string): string | null {
  if (!Array.isArray(items)) return `${where}의 아이템 목록이 없어요.`;
  if (items.length > LAYOUT_MAX_ITEMS) return `${where}에 아이템이 너무 많아요(${LAYOUT_MAX_ITEMS}개까지).`;
  const seen = new Set<string>();
  for (const it of items) {
    const problem = itemProblem(it);
    if (problem) return problem;
    const id = (it as { id: string }).id;
    if (seen.has(id)) return `${where}에 같은 id(${id})가 두 번 있어요.`;
    seen.add(id);
  }
  return null;
}

/** 저장 요청으로 받은 꾸미기 문서를 검사한다. 통과하면 버전을 붙인 문서를 돌려준다. */
export function validateLayoutDocument(value: unknown): ValidateResult {
  const fail = (error: string): ValidateResult => ({ ok: false, error });
  if (!isObject(value)) return fail("꾸미기 문서 모양이 이상해요.");
  if (JSON.stringify(value).length > LAYOUT_MAX_JSON_LENGTH) return fail("꾸미기 문서가 너무 커요.");
  if (!isObject(value.theme)) return fail("테마 모양이 이상해요.");
  const css = value.theme.customCss;
  if (css !== undefined && (typeof css !== "string" || css.length > SKIN_CSS_MAX_LENGTH))
    return fail("커스텀 CSS가 너무 길어요(20만 자까지).");
  if (!isObject(value.blockSettings)) return fail("블록 설정 모양이 이상해요.");

  const mainProblem = itemsProblem(value.items, "첫 탭");
  if (mainProblem) return fail(mainProblem);

  if (value.pageTabs !== undefined) {
    const tabs = value.pageTabs;
    if (!isObject(tabs) || typeof tabs.mainLabel !== "string" || !Array.isArray(tabs.tabs))
      return fail("탭 설정 모양이 이상해요.");
    if (tabs.tabs.length > LAYOUT_MAX_TABS) return fail(`탭이 너무 많아요(${LAYOUT_MAX_TABS}개까지).`);
    const tabIds = new Set<string>();
    for (const tab of tabs.tabs) {
      if (!isObject(tab) || typeof tab.id !== "string" || !tab.id || typeof tab.label !== "string")
        return fail("탭 모양이 이상해요.");
      if (tabIds.has(tab.id)) return fail(`같은 탭 id(${tab.id})가 두 번 있어요.`);
      tabIds.add(tab.id);
      const problem = itemsProblem(tab.items, `탭 "${tab.label}"`);
      if (problem) return fail(problem);
    }
  }

  if (value.pageLayout !== undefined) {
    const layout = value.pageLayout;
    if (!isObject(layout)) return fail("페이지 타입 설정 모양이 이상해요.");
    if (layout.type !== undefined && (typeof layout.type !== "string" || !PAGE_TYPE_SET.has(layout.type)))
      return fail(`페이지 타입을 모르겠어요: ${String(layout.type)}`);
  }

  return { ok: true, doc: { ...upgradeLegacyWidgets(value as unknown as LayoutDocument), version: LAYOUT_VERSION } };
}
