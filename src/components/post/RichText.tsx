import type { RichTextItemResponse } from "@notionhq/client";
import { colorStyle } from "@/lib/render/notion-color";

/** 노션 rich_text 배열을 그대로 그려준다. 굵게/기울임/밑줄/취소선/색/링크 전부. (DEV-SPEC 4장) */
export function RichText({ items }: { items: RichTextItemResponse[] }) {
  if (!items || items.length === 0) return null;

  return (
    <>
      {items.map((item, i) => {
        const { annotations, plain_text: text, href } = item;
        const style = colorStyle(annotations.color);

        let node: React.ReactNode = text;
        if (annotations.code) {
          node = (
            <code className="rounded bg-[var(--pa-line)] px-1 py-0.5 font-mono text-[0.9em]">
              {node}
            </code>
          );
        }
        if (annotations.bold) node = <strong>{node}</strong>;
        if (annotations.italic) node = <em>{node}</em>;
        if (annotations.strikethrough) node = <s>{node}</s>;
        if (annotations.underline) node = <u>{node}</u>;

        const hasStyle = Object.keys(style).length > 0;
        if (hasStyle) {
          node = (
            <span style={style} className={style.backgroundColor ? "rounded-sm px-0.5" : undefined}>
              {node}
            </span>
          );
        }

        if (href) {
          node = (
            <a href={href} className="text-[var(--pa-accent)] underline underline-offset-2" target="_blank" rel="noopener noreferrer">
              {node}
            </a>
          );
        }

        return <span key={i}>{node}</span>;
      })}
    </>
  );
}
