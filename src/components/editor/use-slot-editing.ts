"use client";

import { useEffect, useState } from "react";
import type { LayoutDocument, LayoutItem, SlotFit, WidgetType } from "@/lib/layout/types";
import { MAIN_TAB_ID, applyTabView, viewOfTab } from "@/lib/layout/page-tabs";
import { autoFillSlots, emptyPageSlots, placeItem, type PlaceTarget } from "@/lib/layout/slot-place";
import { addWidget } from "./layout-ops";
import { isGroupSlot } from "@/lib/layout/constellation";
import {
  activeSidebar,
  freeItems,
  isSlotted,
  mobileOrderedItems,
  moveInSlot,
  pageSlotItems,
  pageSlotItemsInOrder,
  pageSlots,
  sidebarItems,
  SIDEBAR_SLOT,
  SLOT_HEIGHT_MAX,
  SLOT_HEIGHT_MIN,
  SLOT_WIDTH_MAX,
  SLOT_WIDTH_MIN,
} from "@/lib/layout/page-layout";

type Updater = (d: LayoutDocument) => LayoutDocument;

/** 오른쪽 패널 "칸에 넣기"에 보여줄 칸. */
export interface SlotOption {
  id: string;
  label: string;
  /** 이미 위젯이 들어 있는 칸(넣으면 원래 위젯과 자리를 바꾼다). */
  occupied: boolean;
}

/**
 * 홈·페어 편집기의 칸 편집(docs/features/page-types.md) — 2단 고정 영역과 페이지 타입이 정한 칸(지면·면·아이콘 칸·그룹).
 * 어떤 타입인지는 몰라도 된다: 칸 목록은 pageSlots(등록부)가 준다.
 * 넣기·옮기기·꺼내기는 모두 placeItem(slot-place.ts)으로 문서 전체를 고친다 — 고정 영역 위젯은 첫 탭의 items에,
 * 페이지 칸은 탭(장)마다 따로 들어 있어서 어느 탭에서든 고정 영역에 넣고 뺄 수 있다. 위젯 설정은 첫 탭에서 고친다.
 * 캔버스(자유 층)에는 칸에 든 위젯을 뺀 문서를 넘긴다.
 */
export function useSlotEditing({
  fullDoc,
  doc,
  currentTabId,
  previewMode,
  selectedId,
  setFull,
  setDoc,
}: {
  fullDoc: LayoutDocument;
  /** 지금 고른 탭의 보기용 문서(viewOfTab). */
  doc: LayoutDocument;
  currentTabId: string;
  previewMode: "desktop" | "mobile";
  selectedId: string | null;
  /** 문서 전체를 고친다(고정 영역). */
  setFull: (updater: Updater) => void;
  /** 지금 탭을 고친다(지면 칸). */
  setDoc: (updater: Updater) => void;
}) {
  const layout = fullDoc.pageLayout;
  const sidebar = activeSidebar(layout);
  const typeSlots = pageSlots(layout, currentTabId);
  const onMainTab = currentTabId === MAIN_TAB_ID;
  const side = sidebarItems(fullDoc.items, sidebar);
  const free = freeItems(doc.items, layout, currentTabId);
  const bySlot = pageSlotItems(doc.items, layout, currentTabId);
  // 모바일 미리보기는 방문자 화면과 같게 칸에 든 위젯을 그리드 맨 위에 쌓는다.
  const slotted = [...side, ...pageSlotItemsInOrder(doc.items, layout, currentTabId)];
  const canvasDoc: LayoutDocument = {
    ...doc,
    items: previewMode === "mobile" && slotted.length > 0 ? mobileOrderedItems(slotted, free) : free,
  };
  const selected = doc.items.find((it) => it.id === selectedId) ?? null;
  // 자리를 바꿨을 때 잠깐 띄우는 안내.
  const [notice, setNotice] = useState<{ text: string; key: number } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function place(id: string, target: PlaceTarget, base: LayoutDocument = fullDoc) {
    const result = placeItem(base, currentTabId, id, target);
    if (result.doc === base && base === fullDoc) return;
    setFull(() => result.doc);
    if (result.notice) setNotice({ text: result.notice, key: Date.now() });
  }

  const slotOptions: SlotOption[] = [
    ...(sidebar ? [{ id: SIDEBAR_SLOT, label: "고정 영역", occupied: false }] : []),
    ...typeSlots.map((s) => ({
      id: s.id,
      label: s.label,
      // 그룹은 위젯을 여러 개 담는다.
      occupied: !isGroupSlot(s.id) && bySlot.has(s.id),
    })),
  ];

  /** 고정 영역 위젯이면 문서 전체, 아니면 지금 탭을 고친다. */
  function mapItem(item: LayoutItem | undefined, fn: (it: LayoutItem) => LayoutItem) {
    if (!item) return;
    const update: Updater = (d) => ({ ...d, items: d.items.map((it) => (it.id === item.id ? fn(it) : it)) });
    if (item.slot === SIDEBAR_SLOT) setFull(update);
    else setDoc(update);
  }
  const find = (id: string) => doc.items.find((it) => it.id === id) ?? side.find((it) => it.id === id);

  return {
    sidebar,
    side,
    bySlot,
    canvasDoc,
    onMainTab,
    slotOptions,
    /** 지금 고른 아이템이 자유 층이라 칸에 넣을 수 있는지. */
    selectedIsFree: Boolean(selected && !isSlotted(selected, layout, currentTabId)),
    notice: notice?.text ?? null,
    noticeKey: notice?.key ?? 0,
    /** 칸에 넣거나 칸끼리 옮기거나 자유 배치로 꺼낸다(끌어다 놓기·버튼 공통). */
    place,
    /** 칸에 넣는다. 한 칸이 이미 차 있으면 원래 위젯과 자리를 바꾼다. */
    insert(id: string, slot: string) {
      place(id, { slot });
    },
    /** 자유 층으로 꺼낸다 — 넣기 전 자리(anchor)로 돌아간다. */
    takeOut(id: string) {
      place(id, { free: null });
    },
    /** 지금 탭에서 자동 채우기로 들어갈 수 있는 자유 배치 위젯 수와 빈 칸 수(여러 개 담는 칸인 그룹이 있으면 무한). */
    fillable: {
      widgets: free.filter((it) => it.kind === "widget").length,
      empty: typeSlots.some((s) => isGroupSlot(s.id)) ? Infinity : typeSlots.filter((s) => !bySlot.has(s.id)).length,
    },
    /** 페이지 칸이 있고 그 안에 위젯이 있는지(칸 모두 비우기 버튼용). */
    pageSlotted: doc.items.filter((it) => it.slot && it.slot !== SIDEBAR_SLOT && isSlotted(it, layout, currentTabId))
      .length,
    /** 빈 칸 자동 채우기. */
    autoFill() {
      const result = autoFillSlots(fullDoc, currentTabId);
      if (result.count === 0) return;
      setFull(() => result.doc);
      setNotice({
        text: `위젯 ${result.count}개를 빈 칸에 차례로 넣었어요. 되돌리기로 취소할 수 있어요.`,
        key: Date.now(),
      });
    },
    /** 칸 모두 비우기(고정 영역 제외). */
    emptyAll() {
      const result = emptyPageSlots(fullDoc, currentTabId);
      if (result.count === 0) return;
      setFull(() => result.doc);
      setNotice({ text: `칸에 든 위젯 ${result.count}개를 자유 배치로 꺼냈어요.`, key: Date.now() });
    },
    /** 새 위젯을 만들어 바로 그 칸에 넣는다. 만든 위젯 id를 돌려준다. */
    addInto(slot: string, widgetType: WidgetType): string {
      const view = addWidget(viewOfTab(fullDoc, currentTabId), widgetType);
      const created = view.items[view.items.length - 1];
      place(created.id, { slot }, applyTabView(fullDoc, currentTabId, view));
      return created.id;
    },
    /** 고정 영역·그룹 안 순서. */
    move(id: string, direction: "up" | "down") {
      const update: Updater = (d) => ({ ...d, items: moveInSlot(d.items, id, direction) });
      if (find(id)?.slot === SIDEBAR_SLOT) setFull(update);
      else setDoc(update);
    },
    setHeight(id: string, h: number) {
      const clamped = Math.min(SLOT_HEIGHT_MAX, Math.max(SLOT_HEIGHT_MIN, Math.round(h)));
      mapItem(find(id), (it) => ({ ...it, size: { ...it.size, h: clamped } }));
    },
    /** 칸 안 크기 맞춤(꽉 채우기·원래 크기와 정렬). */
    setFit(id: string, fit: SlotFit) {
      mapItem(find(id), (it) => ({ ...it, slotFit: fit.mode === "fill" ? undefined : fit }));
    },
    /** 원래 크기로 둘 때의 폭. */
    setWidth(id: string, w: number) {
      const clamped = Math.min(SLOT_WIDTH_MAX, Math.max(SLOT_WIDTH_MIN, Math.round(w)));
      mapItem(find(id), (it) => ({ ...it, size: { ...it.size, w: clamped } }));
    },
    updateConfig(id: string, config: Record<string, unknown>) {
      mapItem(find(id), (it) => (it.kind === "widget" ? { ...it, config } : it));
    },
  };
}
