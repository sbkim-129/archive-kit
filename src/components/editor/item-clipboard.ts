"use client";

import { useCallback, useEffect, useState } from "react";
import type { LayoutDocument, LayoutItem, LayoutScope, StickerAnchor } from "@/lib/layout/types";
import { WIDGET_CATALOG } from "@/lib/widgets/catalog";
import { upgradeLegacyItem } from "@/lib/widgets/legacy";
import { resolveStickerPosition, toPageAnchor, type BlockRect } from "@/lib/layout/sticker-position";

/**
 * 편집 화면의 복제·복사·붙여넣기.
 * - 복제(Ctrl/⌘+D): 고른 스티커·위젯을 같은 페이지에 살짝 비껴서 하나 더 만든다.
 * - 복사(Ctrl/⌘+C) → 붙여넣기(Ctrl/⌘+V): 다른 페이지(홈 → 페어 등)에도 붙일 수 있게 브라우저에 잠깐 적어 둔다.
 *   브라우저 저장공간(localStorage)에만 두므로 같은 브라우저에서만 이어지고, 저장 버튼을 누르기 전엔 서버에 안 간다.
 */

const STORAGE_KEY = "pa-editor-clipboard";
/** 붙인 게 원래 자리와 겹쳐 안 보이는 일이 없도록 오른쪽 아래로 비키는 거리(px). */
const OFFSET_PX = 24;

interface ClipboardEntry {
  item: LayoutItem;
  /** 다른 페이지에 붙일 때 쓸 자리. 블록(글 본문 문단)에 붙어 있던 것도 페이지 기준 자리로 바꿔 둔다. */
  pageAnchor: StickerAnchor;
}

interface ClipboardPayload {
  /** 어느 페이지에서 복사했는지(같은 페이지면 원래 anchor를 그대로 쓴다). */
  pageKey: string;
  entries: ClipboardEntry[];
}

function readClipboard(): ClipboardPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ClipboardPayload;
    return Array.isArray(parsed?.entries) && parsed.entries.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeClipboard(payload: ClipboardPayload): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function shiftAnchor(anchor: StickerAnchor, canvasWidth: number): StickerAnchor {
  if (anchor.mode === "page") {
    const dx = canvasWidth > 0 ? (OFFSET_PX / canvasWidth) * 100 : 2;
    return { ...anchor, xPercent: anchor.xPercent + dx, yPx: anchor.yPx + OFFSET_PX };
  }
  return { ...anchor, dx: anchor.dx + 0.03, dy: anchor.dy + OFFSET_PX };
}

/**
 * 항목들을 새 id로 복사해 문서에 더한다. 겹쳐 쌓인 순서(z)는 그대로 두고 맨 위로 올린다.
 * 이 페이지에서 쓸 수 없는 위젯(예: 글 전용 위젯을 홈에)은 빼고, 몇 개 뺐는지 돌려준다.
 */
function insertCopies(
  doc: LayoutDocument,
  entries: { item: LayoutItem; anchor: StickerAnchor }[],
  scope: LayoutScope,
): { doc: LayoutDocument; newIds: string[]; skipped: number } {
  // 예전에 복사해 둔 것에 합쳐져 없어진 옛 위젯이 있으면 새 위젯으로 바꿔 붙인다.
  const usable = entries
    .map((entry) => ({ ...entry, item: upgradeLegacyItem(entry.item) }))
    .filter(({ item }) => item.kind === "sticker" || WIDGET_CATALOG[item.widgetType]?.availableIn.includes(scope));
  const maxZ = doc.items.reduce((m, it) => Math.max(m, it.z), 0);
  const sorted = [...usable].sort((a, b) => a.item.z - b.item.z);
  const copies = sorted.map(({ item, anchor }, i) => ({
    ...structuredClone(item),
    id: crypto.randomUUID(),
    anchor,
    z: maxZ + 1 + i,
  })) as LayoutItem[];
  return {
    doc: { ...doc, items: [...doc.items, ...copies] },
    newIds: copies.map((c) => c.id),
    skipped: entries.length - usable.length,
  };
}

/**
 * 세 편집 화면(홈·페어·글)이 함께 쓰는 복제·복사·붙여넣기와 단축키.
 * apply는 새 문서와 새로 생긴 항목 id들을 받아 되돌리기 기록에 넣고 그것들을 선택하면 된다.
 */
export function useItemClipboard({
  doc,
  selectedIds,
  scope,
  pageKey,
  blockRects,
  canvasWidth,
  apply,
}: {
  doc: LayoutDocument;
  selectedIds: string[];
  scope: LayoutScope;
  pageKey: string;
  blockRects: BlockRect[];
  canvasWidth: number;
  apply: (next: LayoutDocument, newIds: string[]) => void;
}) {
  const [clipboardCount, setClipboardCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  // 다른 탭(다른 페이지 편집 화면)에서 복사해도 붙여넣기 버튼이 바로 켜지게.
  useEffect(() => {
    const sync = () => setClipboardCount(readClipboard()?.entries.length ?? 0);
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const selectedItems = useCallback(
    () => selectedIds.map((id) => doc.items.find((it) => it.id === id)).filter((it): it is LayoutItem => Boolean(it)),
    [doc.items, selectedIds],
  );

  const duplicate = useCallback(() => {
    const items = selectedItems();
    if (items.length === 0) return;
    const result = insertCopies(
      doc,
      items.map((item) => ({ item, anchor: shiftAnchor(item.anchor, canvasWidth) })),
      scope,
    );
    apply(result.doc, result.newIds);
    setNotice(`${result.newIds.length}개를 복제했어요.`);
  }, [apply, canvasWidth, doc, scope, selectedItems]);

  const copy = useCallback(() => {
    const items = selectedItems();
    if (items.length === 0) return;
    const entries = items.map((item) => {
      const pos = resolveStickerPosition(item.anchor, blockRects, canvasWidth);
      return { item, pageAnchor: toPageAnchor(pos.left, pos.top, canvasWidth) };
    });
    if (!writeClipboard({ pageKey, entries })) {
      setNotice("이 브라우저에서는 복사해 둘 수 없어요.");
      return;
    }
    setClipboardCount(entries.length);
    setNotice(`${entries.length}개를 복사했어요. 다른 페이지 편집 화면에서도 붙여넣을 수 있어요.`);
  }, [blockRects, canvasWidth, pageKey, selectedItems]);

  const paste = useCallback(() => {
    const payload = readClipboard();
    if (!payload) return;
    const samePage = payload.pageKey === pageKey;
    const result = insertCopies(
      doc,
      payload.entries.map(({ item, pageAnchor }) => ({
        item,
        anchor: shiftAnchor(samePage ? item.anchor : pageAnchor, canvasWidth),
      })),
      scope,
    );
    if (result.newIds.length > 0) apply(result.doc, result.newIds);
    setNotice(
      result.newIds.length === 0
        ? "이 페이지에서는 쓸 수 없는 위젯이라 붙이지 않았어요."
        : result.skipped > 0
          ? `${result.newIds.length}개를 붙였어요. 이 페이지에서 쓸 수 없는 위젯 ${result.skipped}개는 뺐어요.`
          : `${result.newIds.length}개를 붙였어요.`,
    );
  }, [apply, canvasWidth, doc, pageKey, scope]);

  useEffect(() => {
    function isTypingTarget(el: Element | null) {
      if (!el) return false;
      return (
        el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.tagName === "SELECT" ||
        (el as HTMLElement).isContentEditable
      );
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      if (isTypingTarget(document.activeElement)) return;
      const key = e.key.toLowerCase();
      // 화면의 글자를 드래그해서 골라 둔 상태면 평소처럼 글자 복사가 되게 둔다.
      if (key === "c" && window.getSelection()?.toString()) return;

      if (key === "d" && selectedIds.length > 0) {
        e.preventDefault();
        duplicate();
      } else if (key === "c" && selectedIds.length > 0) {
        e.preventDefault();
        copy();
      } else if (key === "v" && readClipboard()) {
        e.preventDefault();
        paste();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [copy, duplicate, paste, selectedIds.length]);

  return { duplicate, copy, paste, canPaste: clipboardCount > 0, clipboardCount, notice };
}
