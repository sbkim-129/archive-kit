"use client";

import type { StoredBlock, SyncedPair, SyncedPostSummary } from "@/lib/notion/types";
import { CONTENT_WIDTH_PX, type BlockSetting, type LayoutDocument, type ThemeOverrides } from "@/lib/layout/types";
import { mergeThemes } from "@/lib/layout/merge-theme";
import { Toolbar } from "@/components/editor/Toolbar";
import { RightPanel } from "@/components/editor/RightPanel";
import { EditorError, EditorHint, PreviewModeToggle, ResetToDefaultBar } from "@/components/editor/EditorChrome";
import { useEditorSession } from "@/components/editor/use-editor-session";
import { ThemeTab } from "@/components/editor/ThemeTab";
import { StickerTab, type AssetRef } from "@/components/editor/StickerTab";
import { PostBlockTab } from "@/components/editor/PostBlockTab";
import { CanvasStage } from "@/components/canvas/CanvasStage";
import { useHistory } from "@/components/editor/useHistory";
import { BlockRenderer } from "@/components/post/BlockRenderer";
import { InlineBlockTools } from "@/components/editor/InlineBlockTools";
import { editableBlockOf } from "@/components/editor/BlockSettingControls";
import { ToolRoot } from "@/components/tool";

interface PostEditorProps {
  post: SyncedPostSummary;
  postId: string;
  blocks: StoredBlock[];
  initialLayout: LayoutDocument;
  /** 이 글이 속한 페어의 테마 원본. 글 테마에서 비운 항목이 이걸 따른다. */
  parentTheme?: ThemeOverrides;
  assets: AssetRef[];
  allPairs: SyncedPair[];
  allPosts: SyncedPostSummary[];
}

export function PostEditor({
  post,
  postId,
  blocks,
  initialLayout,
  parentTheme,
  assets: initialAssets,
  allPairs,
  allPosts,
}: PostEditorProps) {
  const history = useHistory<LayoutDocument>(initialLayout);
  const doc = history.current;
  const widgetData = { pairs: allPairs, posts: allPosts, admin: true, currentPostId: postId };
  // 말풍선 설정의 "누구" 버튼·이름 빠른 입력에 쓰는, 이 글 페어의 두 캐릭터 이름.
  const postPair = allPairs.find((p) => p.id === allPosts.find((post) => post.id === postId)?.pairId);
  const speakerNames = { character: postPair?.partnerCharacter, user: postPair?.userCharacter };

  const session = useEditorSession({
    doc,
    setDoc: history.set,
    save: { scope: "post", targetId: postId, name: `글 - ${post.title}`, fullDoc: doc, markSaved: history.markSaved },
    pageKey: `post:${postId}`,
    initialAssets,
  });
  const { activeTab, setActiveTab, previewMode, setPreviewMode, selectedIds, selectedId, setSelectedId } = session;

  function updateBlockSetting(blockId: string, patch: BlockSetting) {
    history.set((d) => ({
      ...d,
      blockSettings: { ...d.blockSettings, [blockId]: { ...d.blockSettings[blockId], ...patch } },
    }));
  }

  function handleResetToDefault() {
    history.set({ theme: {}, items: [], blockSettings: {} });
    setSelectedId(null);
  }

  return (
    <ToolRoot className="flex h-screen flex-col">
      <Toolbar
        title={post.title || "(제목 없음)"}
        dirtyCount={history.dirtyCount}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        saving={session.saving}
        onUndo={history.undo}
        onRedo={history.redo}
        onSave={session.handleSave}
        exitHref={`/posts/${postId}`}
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
          <EditorHint />
          <EditorError message={session.error} />

          <div className="flex flex-1 flex-col gap-4 rounded-2xl border border-[var(--tool-hairline)] bg-[var(--tool-surface-1)] p-6">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium tracking-wide text-[var(--tool-ink-subtle)]">미리보기</span>
              <PreviewModeToggle mode={previewMode} onChange={setPreviewMode} />
            </div>

            <div className="flex-grow overflow-auto rounded-xl bg-[var(--tool-surface-1)] p-6" onMouseDown={() => setSelectedId(null)}>
              <div onMouseDown={(e) => e.stopPropagation()}>
                <CanvasStage
                  doc={doc}
                  mergedTheme={mergeThemes(doc.theme, parentTheme)}
                  previewMode={previewMode}
                  mobileMode="freeform"
                  maxWidth={CONTENT_WIDTH_PX[doc.theme.contentWidth ?? "standard"]}
                  selectedId={selectedId}
                  selectedIds={selectedIds}
                  onSelect={session.selectOnCanvas}
                  {...session.canvasHandlers}
                  widgetData={widgetData}
                >
                  <header className="mb-10">
                    <h1 className="text-3xl font-semibold" style={{ color: "var(--pa-ink)" }}>
                      {post.title || "(제목 없음)"}
                    </h1>
                    <div className="mt-2 text-sm text-[var(--pa-ink-muted)]">
                      {[post.date, post.kind].filter(Boolean).join(" · ")}
                    </div>
                  </header>
                  <BlockRenderer
                    blocks={blocks}
                    editable
                    blockSettings={doc.blockSettings}
                    blockTools={(group) => {
                      const target = editableBlockOf(group);
                      if (!target) return null;
                      const setting = doc.blockSettings[target.id];
                      // 오른쪽으로 붙는 말풍선은 오른쪽 위가 이름·말풍선에 가려서 버튼을 왼쪽에 둔다.
                      const rightBubble = setting?.calloutDisplay === "bubble" && setting.calloutSpeaker === "user";
                      return (
                        <InlineBlockTools
                          kind={target.kind}
                          setting={setting}
                          onChange={(next) => updateBlockSetting(target.id, next)}
                          speakerNames={speakerNames}
                          side={rightBubble ? "left" : "right"}
                        />
                      );
                    }}
                  />
                </CanvasStage>
              </div>
            </div>
          </div>
        </div>

        <RightPanel active={activeTab} onChange={setActiveTab}>
          {activeTab === "theme" && (
            <ThemeTab
              theme={doc.theme}
              themeEditorHref={`/posts/${postId}/edit/theme`}
              parentTheme={parentTheme}
              onChange={(theme) => history.set((d) => ({ ...d, theme }))}
              scope="post"
            />
          )}
          {activeTab === "sticker" && (
            <StickerTab
              {...session.stickerTabProps}
              scope="post"
              widgetData={widgetData}
              showMobileGridControls={false}
              onAddWidget={session.addFreeWidget}
            />
          )}
          {activeTab === "block" && (
            <PostBlockTab
              blocks={blocks}
              blockSettings={doc.blockSettings}
              speakerNames={speakerNames}
              onChange={updateBlockSetting}
            />
          )}
        </RightPanel>
      </div>

      <ResetToDefaultBar onReset={handleResetToDefault} />
    </ToolRoot>
  );
}
