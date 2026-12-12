"use client";

import { useEffect, useRef, useState } from "react";
import type { LayoutDocument, LayoutItemMobile, LayoutScope, WidgetType } from "@/lib/layout/types";
import type { WidgetDataContext, WidgetMeta } from "@/lib/widgets/types";
import { WIDGET_CATALOG, WIDGET_LIST } from "@/lib/widgets/catalog";
import { WIDGET_FORMS } from "@/components/widgets/forms";
import { PICKER_GROUPS, WIDGET_HINTS } from "@/lib/widgets/picker-groups";
import { normalizeLinkUrl } from "@/components/widgets/shared";
import { itemsByZDesc } from "./layout-ops";
import { ArrangePanel } from "./ArrangePanel";
import type { ItemArrange } from "./item-arrange";
import { Button, CheckField, ChoiceButton, Select, TextInput } from "@/components/tool";

export interface AssetRef {
  pathname: string;
  url: string;
}

interface StickerTabProps {
  doc: LayoutDocument;
  /** 위젯 추가 목록을 이 범위에 맞는 것만 보여준다. */
  scope: LayoutScope;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAddSticker: (assetUrl: string) => void;
  onAddWidget: (widgetType: WidgetType) => void;
  onUpdateWidgetConfig: (config: Record<string, unknown>) => void;
  /** 이미 캔버스에 놓인 스티커의 이미지를 다른 것으로 바꾼다. */
  onUpdateStickerAsset: (assetUrl: string) => void;
  /** 레이어 목록에서 한 칸 앞/뒤로 순서를 바꾼다. */
  onMoveLayer: (id: string, direction: "up" | "down") => void;
  onRemoveSelected: () => void;
  onSetAnchorMode: (mode: "block" | "page") => void;
  /** 캔버스 너비(px) 기준 10%씩 위젯 너비를 늘리거나 줄인다. 1이면 +10%, -1이면 -10%. */
  onResizeWidthStep?: (direction: 1 | -1) => void;
  /** 10% 계산 기준이 되는 캔버스 너비. 아직 안 재졌으면(0) 버튼을 숨긴다. */
  canvasWidth?: number;
  onToggleMobileHide: (hide: boolean) => void;
  /** 홈·페어에서만 켠다. 모바일에서는 절대좌표 대신 2칸 그리드를 쓰기 때문. (DEV-SPEC 7장) */
  showMobileGridControls: boolean;
  onSetMobileGrid?: (patch: Partial<LayoutItemMobile>) => void;
  assets: AssetRef[];
  onAssetUploaded: (asset: AssetRef) => void;
  onAssetDeleted: (pathname: string) => void;
  widgetData: WidgetDataContext;
  /** 복제·복사·붙여넣기(useItemClipboard). 여러 개를 골라 두었으면 전부에 적용된다. */
  clipboard?: {
    duplicate: () => void;
    copy: () => void;
    paste: () => void;
    canPaste: boolean;
    clipboardCount: number;
    notice: string | null;
  };
  /** 지금 함께 골라 둔 항목 수(Shift+클릭). 복제·복사 버튼에 몇 개인지 보여준다. */
  selectedCount?: number;
  /** 크기 직접 입력·정렬(useItemArrange). */
  arrange?: ItemArrange;
  /** 선택한 아이템의 칸 설정(2단 고정 영역 넣기·꺼내기·높이). 홈·페어에서만. */
  slotControls?: React.ReactNode;
  /** 칸에 든 아이템이면 위치·크기·회전·고정 방식·모바일 순서 칸을 숨긴다(칸이 정하므로). */
  hidePlacement?: boolean;
  /** 새 위젯을 바로 넣을 수 있는 칸(빈 칸·고정 영역·그룹). 있으면 위젯 목록 위에 "넣을 곳"을 고르는 칸이 생긴다. */
  addTargets?: { id: string; label: string }[];
  /** 고른 넣을 곳(빈 칸의 "+ 위젯 추가"를 눌러도 정해진다). null이면 자유 배치. */
  addTarget?: string | null;
  onChangeAddTarget?: (slot: string | null) => void;
}

/** 이 화면에서 추가할 수 있는 위젯을 묶음(picker-groups.ts)대로 나눈다. 묶음에 없는 위젯은 "기타"의 더보기로. */
function groupForPicker(addable: WidgetMeta[]) {
  const byType = new Map(addable.map((def) => [def.type, def]));
  const placed = new Set<string>();
  const pick = (types: string[]) =>
    types.flatMap((type) => {
      const def = byType.get(type as WidgetMeta["type"]);
      if (!def) return [];
      placed.add(type);
      return [def];
    });
  const groups = PICKER_GROUPS.map((g) => ({ id: g.id, label: g.label, main: pick(g.main), more: pick(g.more) }));
  const leftovers = addable.filter((def) => !placed.has(def.type));
  const etc = groups.find((g) => g.id === "etc");
  if (etc) etc.more.push(...leftovers);
  return groups;
}

export function StickerTab({
  doc,
  scope,
  selectedId,
  onSelect,
  onAddSticker,
  onAddWidget,
  onUpdateWidgetConfig,
  onUpdateStickerAsset,
  onMoveLayer,
  onRemoveSelected,
  onSetAnchorMode,
  onResizeWidthStep,
  canvasWidth = 0,
  onToggleMobileHide,
  showMobileGridControls,
  onSetMobileGrid,
  assets,
  onAssetUploaded,
  onAssetDeleted,
  widgetData,
  clipboard,
  selectedCount = 1,
  arrange,
  slotControls,
  hidePlacement = false,
  addTargets = [],
  addTarget = null,
  onChangeAddTarget,
}: StickerTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const stickerFileInputRef = useRef<HTMLInputElement>(null);
  const [replacingAsset, setReplacingAsset] = useState(false);
  const [showAssetUrlEdit, setShowAssetUrlEdit] = useState(false);
  const [assetUrlDraft, setAssetUrlDraft] = useState("");
  const [showMoreWidgets, setShowMoreWidgets] = useState(false);
  const widgetPickerRef = useRef<HTMLDivElement>(null);
  // 빈 칸에서 "+ 위젯 추가"를 누르면 위젯 목록이 보이게 내려 준다.
  useEffect(() => {
    if (addTarget) widgetPickerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [addTarget]);
  const addTargetLabel = addTargets.find((t) => t.id === addTarget)?.label ?? null;

  async function handleDeleteAsset(pathname: string) {
    if (!confirm("이 에셋을 삭제할까요? 이미 캔버스에 놓인 스티커에서는 사라지지 않지만, 목록에서는 없어져요.")) return;
    setDeletingPath(pathname);
    setError(null);
    const res = await fetch(`/api/admin/assets?pathname=${encodeURIComponent(pathname)}`, { method: "DELETE" });
    setDeletingPath(null);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "삭제에 실패했어요.");
      return;
    }
    onAssetDeleted(pathname);
  }

  const selected = doc.items.find((it) => it.id === selectedId);
  const layers = itemsByZDesc(doc);
  const addableWidgets = WIDGET_LIST.filter((def) => def.availableIn.includes(scope));
  const pickerGroups = groupForPicker(addableWidgets);
  const moreCount = pickerGroups.reduce((n, g) => n + g.more.length, 0);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setUploading(false);

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "업로드에 실패했어요.");
      return;
    }
    const asset = (await res.json()) as AssetRef;
    onAssetUploaded(asset);
  }

  function handleUrlSubmit() {
    const url = normalizeLinkUrl(urlDraft);
    if (!url) return;
    onAddSticker(url);
    setUrlDraft("");
    setShowUrlInput(false);
  }

  async function handleReplaceAssetFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setReplacingAsset(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/assets", { method: "POST", body: form });
    setReplacingAsset(false);

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "업로드에 실패했어요.");
      return;
    }
    const asset = (await res.json()) as AssetRef;
    onAssetUploaded(asset);
    onUpdateStickerAsset(asset.url);
  }

  function handleAssetUrlSubmit() {
    const url = normalizeLinkUrl(assetUrlDraft);
    if (!url) return;
    onUpdateStickerAsset(url);
    setAssetUrlDraft("");
    setShowAssetUrlEdit(false);
  }
  const countLabel = selectedCount > 1 ? ` ${selectedCount}개` : "";

  return (
    <div className="flex flex-col gap-6 p-4">
      {clipboard && (clipboard.canPaste || clipboard.notice) && (
        <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
          {clipboard.canPaste && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--tool-ink-subtle)]">복사해 둔 항목 {clipboard.clipboardCount}개</span>
              <Button
                title="붙여넣기 (Ctrl/⌘+V)"
                onClick={clipboard.paste}
                size="sm"
                className="border-[var(--tool-primary)] text-sm text-[var(--tool-ink)]"
              >
                여기에 붙여넣기
              </Button>
            </div>
          )}
          {clipboard.notice && <p className="text-xs text-[var(--tool-ink)]">{clipboard.notice}</p>}
        </div>
      )}

      {selected && (
        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">
            선택한 {selected.kind === "widget" ? "위젯" : "스티커"}
          </span>
          {slotControls}
          {!hidePlacement && (
          <>
          <div className="flex gap-2">
            {!arrange && (
            <div className="flex-grow rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--tool-ink-subtle)]">크기</span>
                {onResizeWidthStep && canvasWidth > 0 && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="너비 10% 줄이기"
                      onClick={() => onResizeWidthStep(-1)}
                      className="flex h-5 w-5 items-center justify-center rounded border border-[var(--tool-hairline)] text-xs text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      title="너비 10% 늘리기"
                      onClick={() => onResizeWidthStep(1)}
                      className="flex h-5 w-5 items-center justify-center rounded border border-[var(--tool-hairline)] text-xs text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)]"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-1 font-mono text-sm">
                {Math.round(selected.size.w)}×{Math.round(selected.size.h)}
              </div>
            </div>
            )}
            <div className="flex-grow rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
              <div className="text-xs text-[var(--tool-ink-subtle)]">회전</div>
              <div className="mt-1 font-mono text-sm">{Math.round(selected.rotation)}°</div>
            </div>
            <div className="flex-grow rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
              <div className="text-xs text-[var(--tool-ink-subtle)]">레이어</div>
              <div className="mt-1 font-mono text-sm">{selected.z}</div>
            </div>
          </div>
          {arrange && (
            <ArrangePanel
              key={selected.id}
              item={selected}
              selectedCount={selectedCount}
              arrange={arrange}
              onResizeWidthStep={onResizeWidthStep}
            />
          )}
          <div className="flex gap-2">
            <ChoiceButton
              selected={selected.anchor.mode === "block"}
              size="lg"
              className="flex-grow font-medium"
              onClick={() => onSetAnchorMode("block")}
            >
              블록 고정
            </ChoiceButton>
            <ChoiceButton
              selected={selected.anchor.mode === "page"}
              size="lg"
              className="flex-grow font-medium"
              onClick={() => onSetAnchorMode("page")}
            >
              페이지 고정
            </ChoiceButton>
          </div>
          <p className="text-xs leading-relaxed text-[var(--tool-ink-subtle)]">
            {selected.anchor.mode === "block"
              ? "블록 고정 — 가까운 글 내용을 기준으로 자리를 잡아요. 위에 내용이 늘어나거나 줄면 같이 따라 움직여요."
              : "페이지 고정 — 페이지 전체를 기준으로 자리를 고정해요. 내용이 바뀌어도 같은 자리에 그대로 있어요. 배너나 모서리 장식에 어울려요."}
          </p>
          </>
          )}
          <CheckField
            label="모바일에서 숨기기"
            checked={selected.mobile?.hide ?? false}
            onChange={(e) => onToggleMobileHide(e.target.checked)}
          />
          {showMobileGridControls && !hidePlacement && !selected.mobile?.hide && (
            <div className="flex gap-2">
              <label className="flex flex-grow items-center gap-2 text-sm text-[var(--tool-ink-muted)]">
                <span className="shrink-0">순서</span>
                <TextInput
                  type="number"
                  value={selected.mobile?.order ?? 0}
                  onChange={(e) => onSetMobileGrid?.({ order: Number(e.target.value) })}
                  className="w-16"
                />
              </label>
              <label className="flex flex-grow items-center gap-2 text-sm text-[var(--tool-ink-muted)]">
                <span className="shrink-0">너비</span>
                <Select
                  value={selected.mobile?.span ?? 1}
                  onChange={(e) => onSetMobileGrid?.({ span: Number(e.target.value) as 1 | 2 })}
                  className="min-w-0 flex-grow"
                >
                  <option value={1}>1칸</option>
                  <option value={2}>2칸</option>
                </Select>
              </label>
            </div>
          )}

          {selected.kind === "widget" &&
            (() => {
              const def = WIDGET_CATALOG[selected.widgetType];
              const Form = WIDGET_FORMS[selected.widgetType];
              if (!def || !Form) return null;
              return (
                <div className="flex flex-col gap-3 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
                  <span className="text-xs font-medium text-[var(--tool-ink-subtle)]">{def.label} 설정</span>
                  <Form
                  config={selected.config}
                  data={widgetData}
                  onChange={onUpdateWidgetConfig}
                  itemSize={selected.size}
                />
                </div>
              );
            })()}

          {selected.kind === "sticker" && (
            <div className="flex flex-col gap-3 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
              <span className="text-xs font-medium text-[var(--tool-ink-subtle)]">이미지 바꾸기</span>
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selected.assetId}
                  alt=""
                  className="h-12 w-12 rounded-sm border border-[var(--tool-hairline)] bg-[var(--tool-canvas)] object-contain"
                />
                <Button
                  onClick={() => stickerFileInputRef.current?.click()}
                  disabled={replacingAsset}
                  size="md"
                >
                  {replacingAsset ? "올리는 중…" : "파일로 바꾸기"}
                </Button>
                <Button
                  onClick={() => setShowAssetUrlEdit((v) => !v)}
                  size="md"
                >
                  링크로 바꾸기
                </Button>
              </div>
              {showAssetUrlEdit && (
                <div className="flex gap-2">
                  <TextInput
                    value={assetUrlDraft}
                    onChange={(e) => setAssetUrlDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAssetUrlSubmit();
                      }
                    }}
                    placeholder="https://..."
                    className="flex-1"
                    autoFocus
                  />
                  <Button
                    onClick={handleAssetUrlSubmit}
                    size="md"
                    className="shrink-0"
                  >
                    적용
                  </Button>
                </div>
              )}
              <input ref={stickerFileInputRef} type="file" accept="image/*" hidden onChange={handleReplaceAssetFile} />
            </div>
          )}

          {clipboard && (
            <div className="flex gap-2">
              <Button
                title="같은 페이지에 하나 더 (Ctrl/⌘+D)"
                onClick={clipboard.duplicate}
                size="md"
                className="flex-1"
              >
                복제{countLabel}
              </Button>
              <Button
                title="복사해 두고 다른 페이지에서 붙여넣기 (Ctrl/⌘+C)"
                onClick={clipboard.copy}
                size="md"
                className="flex-1"
              >
                복사{countLabel}
              </Button>
            </div>
          )}
          <Button
            onClick={onRemoveSelected}
            size="md"
            className="hover:!text-red-400"
          >
            삭제
          </Button>
        </div>
      )}

      <div className="h-px bg-[var(--tool-hairline)]" />

      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">레이어</span>
        {layers.length === 0 ? (
          <p className="text-sm text-[var(--tool-ink-subtle)]">아직 스티커·위젯이 없어요.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {layers.map((item, i) => (
              <div
                key={item.id}
                className={`flex items-center gap-1.5 rounded-md pl-2.5 pr-1.5 py-1 ${
                  selectedId === item.id
                    ? "bg-[var(--tool-surface-2)] text-[var(--tool-ink)]"
                    : "text-[var(--tool-ink-muted)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className="flex flex-grow items-center gap-2.5 py-1 text-left text-sm"
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded"
                    style={{ backgroundColor: selectedId === item.id ? "var(--tool-primary)" : "#34343a" }}
                  />
                  <span className="flex-grow">
                    {item.kind === "widget" ? (WIDGET_CATALOG[item.widgetType]?.label ?? item.widgetType) : "스티커"}
                  </span>
                  <span className="font-mono text-xs text-[var(--tool-ink-subtle)]">z{item.z}</span>
                </button>
                <div className="flex shrink-0 flex-col">
                  <button
                    type="button"
                    title="앞으로"
                    disabled={i === 0}
                    onClick={() => onMoveLayer(item.id, "up")}
                    className="flex h-4 w-5 items-center justify-center text-[10px] leading-none text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)] disabled:opacity-30"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    title="뒤로"
                    disabled={i === layers.length - 1}
                    onClick={() => onMoveLayer(item.id, "down")}
                    className="flex h-4 w-5 items-center justify-center text-[10px] leading-none text-[var(--tool-ink-subtle)] hover:text-[var(--tool-ink)] disabled:opacity-30"
                  >
                    ▼
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs leading-relaxed text-[var(--tool-ink-tertiary,#62666d)]">겹친 것끼리는 여기서 골라요.</p>
      </div>

      <div className="h-px bg-[var(--tool-hairline)]" />

      <div ref={widgetPickerRef} className="flex scroll-mt-4 flex-col gap-3">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">위젯 추가</span>
        {addTargets.length > 0 && (
          <label
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
              addTargetLabel
                ? "border-[var(--tool-primary)] bg-[rgba(94,106,210,0.12)] text-[var(--tool-ink)]"
                : "border-[var(--tool-hairline)] text-[var(--tool-ink-muted)]"
            }`}
          >
            <span className="shrink-0">넣을 곳</span>
            <select
              value={addTargetLabel ? (addTarget ?? "") : ""}
              onChange={(e) => onChangeAddTarget?.(e.target.value || null)}
              className="h-7 min-w-0 flex-grow rounded-md border border-[var(--tool-hairline)] bg-[var(--tool-canvas)] px-2 text-xs text-[var(--tool-ink)]"
            >
              <option value="">자유 배치(캔버스 위 아무 곳)</option>
              {addTargets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {pickerGroups.map((group) => {
          const shown = showMoreWidgets ? [...group.main, ...group.more] : group.main;
          if (shown.length === 0) return null;
          return (
            <div key={group.id} className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[var(--tool-ink-subtle)]">{group.label}</span>
              <div className="grid grid-cols-2 gap-2">
                {shown.map((def) => {
                  const hint = WIDGET_HINTS[def.type];
                  const rarelyUsed = group.more.includes(def);
                  return (
                    <button
                      key={def.type}
                      type="button"
                      onClick={() => onAddWidget(def.type)}
                      title={hint}
                      className={`flex min-h-10 flex-col items-center justify-center rounded-lg border border-[var(--tool-hairline)] px-2 py-1.5 text-sm hover:text-[var(--tool-ink)] ${
                        rarelyUsed
                          ? "bg-transparent text-[var(--tool-ink-subtle)]"
                          : "bg-[var(--tool-surface-2)] text-[var(--tool-ink-muted)]"
                      }`}
                    >
                      {def.label}
                      {hint && <span className="mt-0.5 text-[10px] leading-tight text-[var(--tool-ink-subtle)]">{hint}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {moreCount > 0 && (
          <Button
            onClick={() => setShowMoreWidgets((v) => !v)}
            size="sm"
            className="btn-dash"
          >
            {showMoreWidgets ? "잘 안 쓰는 위젯 접기" : `잘 안 쓰는 위젯 더보기 (${moreCount}개)`}
          </Button>
        )}
      </div>

      <div className="h-px bg-[var(--tool-hairline)]" />

      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">에셋 라이브러리</span>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="grid grid-cols-4 gap-2">
          {assets.map((asset) => (
            <div key={asset.pathname} className="group relative h-[58px]">
              <button
                type="button"
                onClick={() => onAddSticker(asset.url)}
                className="h-[58px] w-full overflow-hidden rounded-md border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)]"
                title="캔버스에 추가"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.url} alt="" className="h-full w-full object-contain" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteAsset(asset.pathname)}
                disabled={deletingPath === asset.pathname}
                title="에셋 삭제"
                className="absolute -top-1.5 -right-1.5 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs leading-none text-white group-hover:flex disabled:opacity-50"
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex h-[58px] items-center justify-center rounded-md border border-dashed border-[var(--tool-hairline-strong,#34343a)] text-lg text-[var(--tool-ink-subtle)]"
            title="파일로 올리기"
          >
            {uploading ? "···" : "+"}
          </button>
          <button
            type="button"
            onClick={() => setShowUrlInput(true)}
            className="flex h-[58px] items-center justify-center rounded-md border border-dashed border-[var(--tool-hairline-strong,#34343a)] text-xs leading-tight text-[var(--tool-ink-subtle)]"
            title="링크로 추가"
          >
            🔗
            <br />
            링크
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
        </div>
        {showUrlInput && (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <TextInput
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleUrlSubmit();
                  }
                }}
                placeholder="https://..."
                className="flex-1"
                autoFocus
              />
              <Button
                onClick={handleUrlSubmit}
                size="md"
              >
                캔버스에 추가
              </Button>
            </div>
            <button
              type="button"
              onClick={() => setShowUrlInput(false)}
              className="self-start text-xs text-[var(--tool-ink-subtle)] underline"
            >
              취소
            </button>
            <p className="text-xs text-[var(--tool-ink-subtle)]">
              링크로 추가한 이미지는 에셋 라이브러리에는 남지 않고 캔버스에 바로 놓여요. 이 사이트를 거치지 않고 그
              주소에서 바로 불러오는 것이라, 비공개 글의 공개 범위 보호를 받지 않아요.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
