"use client";

import { useCallback, useState } from "react";
import type { LayoutDocument, LayoutItemMobile, LayoutScope, StickerItem, WidgetType } from "@/lib/layout/types";
import { resolveStickerPosition, toBlockAnchor, toPageAnchor, type BlockRect } from "@/lib/layout/sticker-position";
import type { Tab } from "./RightPanel";
import type { AssetRef } from "./StickerTab";
import { useItemArrange } from "./item-arrange";
import { useItemClipboard } from "./item-clipboard";
import { addSticker, addWidget, moveLayer, removeItem, updateItem } from "./layout-ops";

export type PreviewMode = "desktop" | "mobile";
type DocUpdater = LayoutDocument | ((d: LayoutDocument) => LayoutDocument);

interface EditorSessionOptions {
  /** 지금 편집 중인 문서. 홈·페어에서 탭을 나눴으면 고른 탭의 항목을 items에 넣은 "보기용" 문서. */
  doc: LayoutDocument;
  /** doc을 고쳐 되돌리기 기록에 넣는다(탭을 쓰면 그 탭 자리에). */
  setDoc: (next: DocUpdater) => void;
  /** 저장 버튼이 보낼 것. fullDoc은 탭 전체가 든 문서. */
  save: { scope: LayoutScope; targetId: string; name: string; fullDoc: LayoutDocument; markSaved: () => void };
  /** 복사·붙여넣기가 "같은 페이지인지" 구분하는 이름(home, pair:<id>, post:<id>). */
  pageKey: string;
  initialAssets: AssetRef[];
}

/**
 * 홈·페어·글 편집 화면이 함께 쓰는 편집 상태와 동작(리팩토링 R2):
 * 선택(Shift 다중 선택), 오른쪽 패널 탭, 데스크톱·모바일 미리보기, 스티커 이미지 목록, 저장, 캔버스 크기 재기,
 * 정렬·크기(arrange), 복제·복사·붙여넣기(clipboard), 그리고 캔버스(CanvasStage)·스티커 탭(StickerTab)에 그대로 넘길 조작 묶음.
 * 화면마다 다른 것(탭·칸·블록 설정)은 각 편집기(PageEditor, PostEditor)가 따로 다룬다.
 */
export function useEditorSession({ doc, setDoc, save, pageKey, initialAssets }: EditorSessionOptions) {
  const [activeTab, setActiveTab] = useState<Tab>("sticker");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("desktop");
  /** Shift+클릭으로 여러 개를 함께 선택할 수 있어서 배열로 들고, selectedId는 그중 마지막(=오른쪽 패널에 보일 하나)을 가리킨다. */
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedId = selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null;
  function setSelectedId(id: string | null) {
    setSelectedIds(id ? [id] : []);
  }
  const [assets, setAssets] = useState<AssetRef[]>(initialAssets);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [measured, setMeasured] = useState<{ rects: BlockRect[]; width: number }>({ rects: [], width: 0 });
  const arrange = useItemArrange({
    doc,
    selectedIds,
    blockRects: measured.rects,
    canvasWidth: measured.width,
    apply: (next) => setDoc(next),
  });
  const clipboard = useItemClipboard({
    doc,
    selectedIds,
    scope: save.scope,
    pageKey,
    blockRects: measured.rects,
    canvasWidth: measured.width,
    apply: (next, newIds) => {
      setDoc(next);
      setSelectedIds(newIds);
      setActiveTab("sticker");
    },
  });

  const onMeasure = useCallback((rects: BlockRect[], width: number) => setMeasured({ rects, width }), []);

  const selected = doc.items.find((it) => it.id === selectedId) ?? null;

  /** 캔버스에서 스티커·위젯 영역을 클릭하면 다른 탭에 있었어도 바로 설정이 보이게 탭을 같이 전환한다.
   * Shift+클릭이면 선택 목록에 더하거나 뺀다(다중 선택). */
  function selectOnCanvas(id: string | null, shiftKey?: boolean) {
    if (id === null) {
      setSelectedIds([]);
      return;
    }
    setSelectedIds((prev) => (shiftKey ? (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]) : [id]));
    setActiveTab("sticker");
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/layout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ scope: save.scope, targetId: save.targetId, name: save.name, doc: save.fullDoc }),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "저장에 실패했어요.");
      return;
    }
    save.markSaved();
  }

  /** 새 위젯을 자유 배치로 더하고 고른다. */
  function addFreeWidget(widgetType: WidgetType) {
    const next = addWidget(doc, widgetType);
    setDoc(next);
    setSelectedId(next.items[next.items.length - 1].id);
  }

  /** CanvasStage에 그대로 넘기는 끌기·크기·회전·인라인 편집 처리. */
  const canvasHandlers = {
    onMeasure,
    onMoveEnd: (id: string, anchor: StickerItem["anchor"]) => setDoc((d) => updateItem(d, id, { anchor })),
    onMoveEndMany: (updates: { id: string; anchor: StickerItem["anchor"] }[]) =>
      setDoc((d) => updates.reduce((doc, u) => updateItem(doc, u.id, { anchor: u.anchor }), d)),
    onResizeEnd: (id: string, size: { w: number; h: number }, anchor: StickerItem["anchor"]) =>
      setDoc((d) => updateItem(d, id, { size, anchor })),
    onRotateEnd: (id: string, rotation: number) => setDoc((d) => updateItem(d, id, { rotation })),
    onUpdateItemConfig: (id: string, config: Record<string, unknown>) => setDoc((d) => updateItem(d, id, { config })),
  };

  /** StickerTab에 그대로 넘기는 것들(위젯 추가·칸 설정처럼 화면마다 다른 것은 뺐다). */
  const stickerTabProps = {
    doc,
    clipboard,
    arrange,
    selectedCount: selectedIds.length,
    selectedId,
    onSelect: setSelectedId,
    assets,
    onAssetUploaded: (asset: AssetRef) => setAssets((prev) => [...prev, asset]),
    onAssetDeleted: (pathname: string) => setAssets((prev) => prev.filter((a) => a.pathname !== pathname)),
    onAddSticker: (url: string) => {
      const next = addSticker(doc, url);
      setDoc(next);
      setSelectedId(next.items[next.items.length - 1].id);
    },
    onUpdateWidgetConfig: (config: Record<string, unknown>) => {
      if (!selectedId) return;
      setDoc((d) => updateItem(d, selectedId, { config }));
    },
    onUpdateStickerAsset: (assetId: string) => {
      if (!selectedId) return;
      setDoc((d) => updateItem(d, selectedId, { assetId }));
    },
    onMoveLayer: (id: string, direction: "up" | "down") => {
      setDoc((d) => moveLayer(d, id, direction));
    },
    onRemoveSelected: () => {
      if (!selectedId) return;
      setDoc((d) => removeItem(d, selectedId));
      setSelectedId(null);
    },
    onSetAnchorMode: (mode: "block" | "page") => {
      if (!selected) return;
      const pos = resolveStickerPosition(selected.anchor, measured.rects, measured.width);
      const anchor =
        mode === "block"
          ? toBlockAnchor(pos.left, pos.top, measured.rects)
          : toPageAnchor(pos.left, pos.top, measured.width);
      setDoc((d) => updateItem(d, selected.id, { anchor }));
    },
    onResizeWidthStep: (direction: 1 | -1) => {
      if (!selected || measured.width <= 0) return;
      const step = measured.width * 0.1;
      const w = Math.max(20, Math.round(selected.size.w + direction * step));
      setDoc((d) => updateItem(d, selected.id, { size: { ...selected.size, w } }));
    },
    canvasWidth: measured.width,
    onToggleMobileHide: (hide: boolean) => {
      if (!selected) return;
      setDoc((d) => updateItem(d, selected.id, { mobile: { ...selected.mobile, hide } }));
    },
    onSetMobileGrid: (patch: Partial<LayoutItemMobile>) => {
      if (!selected) return;
      setDoc((d) => updateItem(d, selected.id, { mobile: { ...selected.mobile, ...patch } }));
    },
  };

  return {
    activeTab,
    setActiveTab,
    previewMode,
    setPreviewMode,
    selectedIds,
    setSelectedIds,
    selectedId,
    setSelectedId,
    selected,
    selectOnCanvas,
    saving,
    error,
    handleSave,
    addFreeWidget,
    canvasHandlers,
    stickerTabProps,
  };
}
