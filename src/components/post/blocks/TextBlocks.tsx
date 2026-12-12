import type { StoredBlock } from "@/lib/notion/types";
import type { CalloutDisplay, CalloutSpeaker, QuoteDisplay } from "@/lib/layout/types";
import type { CalloutContent, HeadingContent, TextLikeContent, ToDoContent } from "@/lib/render/block-content";
import { colorStyle } from "@/lib/render/notion-color";
import { RichText } from "../RichText";
import { BlockRenderer } from "../BlockRenderer";

export function Paragraph({ content }: { content: TextLikeContent }) {
  if (content.rich_text.length === 0) return <p className="pa-paragraph my-4">&nbsp;</p>;
  return (
    <p className="pa-paragraph my-4 leading-7" style={colorStyle(content.color)}>
      <RichText items={content.rich_text} />
    </p>
  );
}

const HEADING_TAG = { heading_1: "h1", heading_2: "h2", heading_3: "h3" } as const;
const HEADING_CLASS = {
  heading_1: "pa-heading pa-h1 mt-8 mb-3 text-2xl font-semibold tracking-tight",
  heading_2: "pa-heading pa-h2 mt-6 mb-2 text-xl font-semibold tracking-tight",
  heading_3: "pa-heading pa-h3 mt-5 mb-2 text-lg font-semibold",
} as const;

export function Heading({
  type,
  content,
  childBlocks,
}: {
  type: "heading_1" | "heading_2" | "heading_3";
  content: HeadingContent;
  childBlocks: StoredBlock[];
}) {
  const Tag = HEADING_TAG[type];
  const heading = (
    <Tag className={HEADING_CLASS[type]} style={colorStyle(content.color)}>
      <RichText items={content.rich_text} />
    </Tag>
  );

  if (content.is_toggleable) {
    return (
      <details className="pa-toggle my-2">
        <summary className="cursor-pointer list-none">{heading}</summary>
        <div className="mt-2 pl-4">
          <BlockRenderer blocks={childBlocks} />
        </div>
      </details>
    );
  }

  return heading;
}

export function Quote({
  content,
  childBlocks,
  display = "default",
}: {
  content: TextLikeContent;
  childBlocks: StoredBlock[];
  display?: QuoteDisplay;
}) {
  if (display === "narration") {
    return (
      <div
        className="pa-narration my-6 text-center text-sm italic"
        style={{ color: "var(--pa-ink-muted)", ...colorStyle(content.color) }}
      >
        <RichText items={content.rich_text} />
        {childBlocks.length > 0 && (
          <div className="mt-2 not-italic">
            <BlockRenderer blocks={childBlocks} />
          </div>
        )}
      </div>
    );
  }

  return (
    <blockquote
      className="pa-quote my-4 border-l-2 pl-4 italic"
      style={{ borderColor: "var(--pa-line)", ...colorStyle(content.color) }}
    >
      <RichText items={content.rich_text} />
      {childBlocks.length > 0 && (
        <div className="mt-2 not-italic">
          <BlockRenderer blocks={childBlocks} />
        </div>
      )}
    </blockquote>
  );
}

export function Callout({
  content,
  childBlocks,
  display = "default",
  speaker = "character",
  speakerName,
}: {
  content: CalloutContent;
  childBlocks: StoredBlock[];
  display?: CalloutDisplay;
  speaker?: CalloutSpeaker;
  speakerName?: string;
}) {
  const icon =
    content.icon?.type === "emoji" ? (
      <span>{content.icon.emoji}</span>
    ) : content.icon?.type === "external" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={content.icon.external.url} alt="" className="h-5 w-5" />
    ) : null;

  const hasCustomBg = content.color && content.color !== "default";

  if (display === "bubble") {
    // 상대 캐릭터는 왼쪽(왼쪽 아래 모서리가 꼬리), 유저 캐릭터는 오른쪽(오른쪽 아래 모서리가 꼬리).
    // 색은 테마의 "말풍선 상대/유저" 색을 쓰고, 테마에서 안 정했으면 포인트 색을 옅게 섞은 기본색.
    const isUser = speaker === "user";
    const bubbleBg = isUser
      ? "var(--pa-bubble-user, color-mix(in srgb, var(--pa-accent) 30%, var(--pa-paper, white)))"
      : "var(--pa-bubble-char, var(--pa-accent-soft))";
    return (
      <div
        className={`pa-bubble-row ${isUser ? "pa-bubble-user" : "pa-bubble-character"} my-4 flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}
      >
        {speakerName && (
          <span className="pa-bubble-name px-1 text-xs" style={{ color: "var(--pa-ink-muted)" }}>
            {speakerName}
          </span>
        )}
        <div
          className={`pa-bubble flex max-w-[80%] gap-2.5 px-4 py-3 ${isUser ? "flex-row-reverse text-left" : ""}`}
          style={{
            backgroundColor: hasCustomBg ? undefined : bubbleBg,
            // 네 모서리를 한 번에 적는다(왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래). 모서리 하나만 따로 덮어쓰면
            // 편집 화면에서 왼쪽↔오른쪽을 바꿀 때 예전 모서리 값이 남아 양쪽 다 둥글게 보이는 일이 있었다.
            borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
            ...colorStyle(content.color),
          }}
        >
          {icon && <div className="shrink-0">{icon}</div>}
          <div>
            <RichText items={content.rich_text} />
            {childBlocks.length > 0 && (
              <div className="mt-2">
                <BlockRenderer blocks={childBlocks} />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="pa-callout my-4 flex gap-3 rounded-md p-4"
      style={{
        backgroundColor: hasCustomBg ? undefined : "var(--pa-accent-soft)",
        ...colorStyle(content.color),
      }}
    >
      {icon && <div className="shrink-0">{icon}</div>}
      <div>
        <RichText items={content.rich_text} />
        {childBlocks.length > 0 && (
          <div className="mt-2">
            <BlockRenderer blocks={childBlocks} />
          </div>
        )}
      </div>
    </div>
  );
}

export function ToDo({ content, childBlocks }: { content: ToDoContent; childBlocks: StoredBlock[] }) {
  return (
    <div className="pa-todo my-1.5 flex items-start gap-2">
      <input type="checkbox" checked={content.checked} readOnly className="mt-1" />
      <div className={content.checked ? "text-[var(--pa-ink-muted)] line-through" : undefined}>
        <RichText items={content.rich_text} />
        {childBlocks.length > 0 && (
          <div className="mt-1">
            <BlockRenderer blocks={childBlocks} />
          </div>
        )}
      </div>
    </div>
  );
}

export function Toggle({ content, childBlocks }: { content: TextLikeContent; childBlocks: StoredBlock[] }) {
  return (
    <details className="pa-toggle my-2">
      <summary className="cursor-pointer">
        <RichText items={content.rich_text} />
      </summary>
      <div className="mt-2 pl-4">
        <BlockRenderer blocks={childBlocks} />
      </div>
    </details>
  );
}

export function Divider() {
  return <hr className="pa-divider my-6" style={{ borderColor: "var(--pa-line)" }} />;
}

export function ListItem({ content, childBlocks }: { content: TextLikeContent; childBlocks: StoredBlock[] }) {
  return (
    <li className="pa-list-item my-1 leading-7">
      <RichText items={content.rich_text} />
      {childBlocks.length > 0 && (
        <div className="mt-1">
          <BlockRenderer blocks={childBlocks} />
        </div>
      )}
    </li>
  );
}
