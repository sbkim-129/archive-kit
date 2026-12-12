import { Fragment, type ElementType, type ReactNode } from "react";
import type { StoredBlock } from "@/lib/notion/types";
import type { BlockSetting } from "@/lib/layout/types";
import { groupBlocks, type BlockGroup } from "@/lib/render/group-blocks";
import { asTextLike, type BookmarkContent, type CalloutContent, type CodeContent, type HeadingContent, type HtmlContent, type ToDoContent } from "@/lib/render/block-content";
import { RichText } from "./RichText";
import { ImageGroup } from "./blocks/ImageGroup";
import { HtmlBlock } from "./blocks/HtmlBlock";
import { BookmarkBlock } from "./blocks/BookmarkBlock";
import { TableBlock, type TableContent } from "./blocks/TableBlock";
import { Callout, Divider, Heading, ListItem, Paragraph, Quote, ToDo, Toggle } from "./blocks/TextBlocks";

function renderSingle(block: StoredBlock, setting: BlockSetting | undefined) {
  switch (block.type) {
    case "paragraph": {
      const content = asTextLike(block.content);
      return content && <Paragraph content={content} />;
    }
    case "heading_1":
    case "heading_2":
    case "heading_3":
      return (
        <Heading type={block.type} content={block.content as HeadingContent} childBlocks={block.children} />
      );
    case "quote": {
      const content = asTextLike(block.content);
      return content && <Quote content={content} childBlocks={block.children} display={setting?.quoteDisplay} />;
    }
    case "callout":
      return (
        <Callout
          content={block.content as CalloutContent}
          childBlocks={block.children}
          display={setting?.calloutDisplay}
          speaker={setting?.calloutSpeaker}
          speakerName={setting?.calloutName}
        />
      );
    case "to_do":
      return <ToDo content={block.content as ToDoContent} childBlocks={block.children} />;
    case "toggle": {
      const content = asTextLike(block.content);
      return content && <Toggle content={content} childBlocks={block.children} />;
    }
    case "divider":
      return <Divider />;
    case "table":
      return <TableBlock content={block.content as TableContent | undefined} rows={block.children} />;
    case "bookmark": {
      const content = block.content as BookmarkContent | undefined;
      return content?.url ? <BookmarkBlock content={content} /> : null;
    }
    case "code": {
      const content = block.content as CodeContent | HtmlContent;
      if (content.language === "html") {
        return <HtmlBlock content={content as HtmlContent} heightSetting={setting?.html} />;
      }
      const code = content as CodeContent;
      return (
        <pre className="pa-code my-4 overflow-x-auto rounded-md p-4 font-mono text-sm" style={{ backgroundColor: "var(--pa-line)" }}>
          <code>
            <RichText items={code.rich_text} />
          </code>
        </pre>
      );
    }
    default: {
      // 지원하지 못하는 블록: 깨뜨리지 않고 텍스트로 폴백. (DEV-SPEC 4장)
      const content = asTextLike(block.content);
      return content && content.rich_text.length > 0 ? <Paragraph content={content} /> : null;
    }
  }
}

interface BlockRendererProps {
  blocks: StoredBlock[];
  /** 편집 모드에서 스티커를 블록에 고정하려고, 또는 읽는 면에서 스티커 위치를 재려고 각 블록 덩어리에 data-block-id를 붙인다. */
  editable?: boolean;
  /** 이미지 그룹 표시 방식, HTML 블록 높이 등 글 꾸미기 설정. */
  blockSettings?: Record<string, BlockSetting>;
  /** 편집 모드에서 블록 옆에 띄울 도구(예: 스타일 드롭다운). editable일 때만 쓴다. */
  blockTools?: (group: BlockGroup) => ReactNode;
}

/** 사라진(removed) 블록은 방문자에게 보여주지 않는다. 원본은 그대로 보관돼 있다. */
export function BlockRenderer({ blocks, editable = false, blockSettings = {}, blockTools }: BlockRendererProps) {
  const groups = groupBlocks(blocks);
  const Wrap: ElementType = editable ? "div" : Fragment;
  // 편집 모드의 블록 감싸개: 스티커 고정용 id + 블록 옆 도구가 기준으로 삼을 자리(relative, 마우스 올림 감지).
  const wrapPropsOf = (id: string) => (editable ? { "data-block-id": id, className: "group/block relative" } : {});
  const toolsOf = (group: BlockGroup) => (editable ? blockTools?.(group) : null);

  return (
    <>
      {groups.map((group) => {
        if (group.kind === "images") {
          const id = group.items[0].id;
          return (
            <Wrap key={id} {...wrapPropsOf(id)}>
              <ImageGroup items={group.items} display={blockSettings[id]?.imageGroupDisplay} />
              {toolsOf(group)}
            </Wrap>
          );
        }

        if (group.kind === "list") {
          const items = group.items.map((block) => {
            const content = asTextLike(block.content);
            return content && <ListItem key={block.id} content={content} childBlocks={block.children} />;
          });
          const list = group.ordered ? (
            <ol className="pa-list my-3 list-decimal pl-6">{items}</ol>
          ) : (
            <ul className="pa-list my-3 list-disc pl-6">{items}</ul>
          );
          return (
            <Wrap key={group.items[0].id} {...wrapPropsOf(group.items[0].id)}>
              {list}
            </Wrap>
          );
        }

        return (
          <Wrap key={group.block.id} {...wrapPropsOf(group.block.id)}>
            {renderSingle(group.block, blockSettings[group.block.id])}
            {toolsOf(group)}
          </Wrap>
        );
      })}
    </>
  );
}
