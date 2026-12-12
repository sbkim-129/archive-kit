import type { ComponentType } from "react";
import type { SyncedPostSummary } from "@/lib/notion/types";
import { VISIBILITY } from "@/config/notion";
import { fileUrl } from "@/config/paths";

export type ViewTemplateId =
  | "list"
  | "gallery"
  | "timelineVertical"
  | "timelineHorizontal"
  | "calendar"
  | "card"
  | "polaroid"
  | "postit"
  | "filmstrip"
  | "receipt"
  | "bookshelf"
  | "letter";

/** 이미지를 실제로 보여주는 템플릿(갤러리·폴라로이드·필름 스트립)만 이 옵션을 쓴다. */
export const IMAGE_TEMPLATES: ViewTemplateId[] = ["gallery", "polaroid", "filmstrip"];

export interface ViewTemplateProps {
  posts: SyncedPostSummary[];
  /** cover: 꽉 채우고 잘림. contain: 안 잘리게 전체 보임. 비우면 cover. IMAGE_TEMPLATES에서만 쓴다. */
  imageFit?: "cover" | "contain";
  /** "리스트" 템플릿에서만 쓴다. compact(기본): 촘촘하게. comfortable: 요약도 같이 넓게. */
  listDensity?: "compact" | "comfortable";
  /** "갤러리" 템플릿에서만 쓴다. grid(기본): 칸을 채우고 줄바꿈. scroll: 가로로 한 줄 스크롤. */
  galleryLayout?: "grid" | "scroll";
}

export function fmtDate(date: string | null): string {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

function fmtDateDotted(date: string | null): string {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export function coverUrl(post: SyncedPostSummary): string | null {
  return post.coverPath ? fileUrl(post.coverPath) : null;
}

/** 비밀번호로 잠긴 글은 목록에서도 자물쇠 표시를 붙여서, 내용을 열어봐야 알 수 있다는 걸 미리 알려준다. */
export function titleText(post: SyncedPostSummary): string {
  const lock = post.visibility === VISIBILITY.password ? "🔒 " : "";
  return `${lock}${post.title || "(제목 없음)"}`;
}

function EmptyState() {
  return <p className="py-4 text-center text-xs" style={{ color: "var(--pa-ink-faint)" }}>보여줄 글이 없어요.</p>;
}

/** 기본 · 리스트 — 날짜와 제목만. 글이 많아도 흐트러지지 않는다. */
function ListTemplate({ posts, listDensity = "compact" }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  const comfortable = listDensity === "comfortable";
  return (
    <div className="flex h-full flex-col overflow-hidden">
      {posts.map((post) => (
        <a
          key={post.id}
          href={`/posts/${post.id}`}
          className={`flex border-b no-underline ${
            comfortable ? "flex-col gap-1 py-3.5 text-sm" : "items-baseline gap-3.5 py-2.5 text-[13px]"
          }`}
          style={{ borderColor: "var(--pa-line)", color: "var(--pa-ink)" }}
        >
          {comfortable ? (
            <>
              <span className="flex items-baseline gap-2">
                <span className="flex-grow font-medium">{titleText(post)}</span>
                <span className="shrink-0 text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>{fmtDate(post.date)}</span>
              </span>
              {post.summary && (
                <span className="truncate text-[12px]" style={{ color: "var(--pa-ink-muted)" }}>{post.summary}</span>
              )}
            </>
          ) : (
            <>
              <span className="text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>{fmtDate(post.date)}</span>
              <span className="flex-grow truncate">{titleText(post)}</span>
            </>
          )}
        </a>
      ))}
    </div>
  );
}

/** 기본 · 갤러리 — 커버 이미지 중심. grid: 3칸 그리드. scroll: 가로 한 줄 스크롤. */
function GalleryTemplate({ posts, imageFit = "cover", galleryLayout = "grid" }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  const isScroll = galleryLayout === "scroll";
  return (
    <div className={isScroll ? "no-scrollbar flex gap-3 overflow-x-auto" : "grid grid-cols-3 gap-3 overflow-hidden"}>
      {posts.map((post) => (
        <a key={post.id} href={`/posts/${post.id}`} className={`no-underline ${isScroll ? "w-24 shrink-0" : ""}`}>
          <div className="aspect-square overflow-hidden rounded-sm" style={{ backgroundColor: "var(--pa-accent-soft)" }}>
            {coverUrl(post) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl(post)!} alt="" className="h-full w-full" style={{ objectFit: imageFit }} />
            )}
          </div>
          <div className="mt-1.5 truncate text-[11px]" style={{ color: "var(--pa-ink-muted)" }}>
            {titleText(post)}
          </div>
        </a>
      ))}
    </div>
  );
}

/** 기본 · 세로 연표 — 시간 순서가 중요할 때. */
function TimelineVerticalTemplate({ posts }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  return (
    <div className="flex flex-col gap-4 overflow-hidden">
      {posts.map((post, i) => (
        <a key={post.id} href={`/posts/${post.id}`} className="flex gap-3.5 no-underline">
          <span
            className="mt-1.5 h-[7px] w-[7px] shrink-0 rounded-full"
            style={{ backgroundColor: i === 0 ? "var(--pa-accent)" : "var(--pa-line)" }}
          />
          <span className="flex-grow">
            <span className="block text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>{fmtDateDotted(post.date)}</span>
            <span className="mt-1 block text-[13px]" style={{ color: "var(--pa-ink)" }}>{titleText(post)}</span>
          </span>
        </a>
      ))}
    </div>
  );
}

/** 기본 · 가로 연표 — 넓은 자리에서 흐름을 볼 때. */
/** 가로 연표 한 칸의 기본 최소 너비(px). 항목이 많아 위젯 폭을 넘으면 줄이지 않고 가로로 스크롤된다. */
export const HORIZONTAL_TIMELINE_ITEM_WIDTH = 140;

export interface HorizontalTimelineEntry {
  key: string;
  date: string;
  title: string;
  href?: string;
  imageSrc?: string | null;
}

/**
 * 가로 연표(글에서 자동·손으로 입력 공용). 예전엔 항목을 위젯 폭에 억지로 나눠 넣고 제목을 두 줄에서 잘라서
 * 내용이 잘렸다 — 이제 칸마다 최소 너비를 두고, 넘치면 가로로 스크롤하며, 날짜·제목은 전부 보인다.
 * 가로선은 칸마다 따로 그려서 스크롤해도 끝까지 이어진다.
 */
export function HorizontalTimeline({
  entries,
  itemWidth = HORIZONTAL_TIMELINE_ITEM_WIDTH,
}: {
  entries: HorizontalTimelineEntry[];
  itemWidth?: number;
}) {
  return (
    <div className="pa-thin-scroll overflow-x-auto pb-1.5">
      <div className="flex pt-1">
        {entries.map((entry, i) => {
          const body = (
            <>
              <span className="absolute left-0 right-0 top-[4px] h-px" style={{ backgroundColor: "var(--pa-line)" }} />
              <span
                className="relative h-[9px] w-[9px] shrink-0 rounded-full"
                style={{ backgroundColor: i === 0 ? "var(--pa-accent)" : "var(--pa-line)" }}
              />
              {entry.imageSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={entry.imageSrc} alt="" className="h-9 w-9 rounded-sm object-cover" />
              )}
              <span className="break-keep text-[11px] leading-snug" style={{ color: "var(--pa-ink-faint)" }}>
                {entry.date}
              </span>
              <span className="break-keep text-[12px] leading-snug" style={{ color: "var(--pa-ink)" }}>
                {entry.title}
              </span>
            </>
          );
          const className = "relative flex flex-col items-center gap-2 px-2 text-center no-underline";
          const style = { flex: `1 0 ${itemWidth}px` };
          return entry.href ? (
            <a key={entry.key} href={entry.href} className={className} style={style}>
              {body}
            </a>
          ) : (
            <div key={entry.key} className={className} style={style}>
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TimelineHorizontalTemplate({ posts }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  return (
    <HorizontalTimeline
      entries={posts.map((post) => ({ key: post.id, href: `/posts/${post.id}`, date: fmtDate(post.date), title: titleText(post) }))}
    />
  );
}

/** 기본 · 캘린더 — 기록한 날짜가 한눈에. */
function CalendarTemplate({ posts }: ViewTemplateProps) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const markedDays = new Set(
    posts
      .map((p) => (p.date ? new Date(p.date) : null))
      .filter((d): d is Date => d !== null && !Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month)
      .map((d) => d.getDate()),
  );
  const firstWeekday = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(firstWeekday).fill(null), ...Array.from({ length: totalDays }, (_, i) => i + 1)];

  return (
    <div className="flex flex-col gap-2 overflow-hidden">
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px]" style={{ color: "var(--pa-ink-faint)" }}>
        {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, i) => (
          <span
            key={i}
            className="flex h-6 items-center justify-center rounded-sm text-[11px]"
            style={{
              backgroundColor: day && markedDays.has(day) ? "var(--pa-accent-soft)" : "transparent",
              color: day && markedDays.has(day) ? "var(--pa-accent)" : "var(--pa-ink-muted)",
            }}
          >
            {day ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 기본 · 카드 — 요약까지 같이 보고 싶을 때. */
function CardTemplate({ posts }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  return (
    <div className="grid grid-cols-2 gap-3 overflow-hidden">
      {posts.map((post, i) => (
        <a
          key={post.id}
          href={`/posts/${post.id}`}
          className="block px-3.5 py-3 no-underline"
          style={{
            backgroundColor: "var(--pa-bg)",
            borderLeft: `2px solid ${i === 0 ? "var(--pa-accent)" : "var(--pa-line)"}`,
          }}
        >
          <div className="text-[10px]" style={{ color: "var(--pa-ink-faint)" }}>{fmtDate(post.date)}</div>
          <div className="mt-1.5 line-clamp-2 text-[12px] leading-snug" style={{ color: "var(--pa-ink)" }}>
            {titleText(post)}
          </div>
        </a>
      ))}
    </div>
  );
}

/** 꾸미기 · 폴라로이드 — 일러스트를 모아 둘 때. */
function PolaroidTemplate({ posts, imageFit = "cover" }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  return (
    <div className="flex flex-wrap items-start justify-center gap-4 overflow-hidden">
      {posts.map((post, i) => (
        <a
          key={post.id}
          href={`/posts/${post.id}`}
          className="block no-underline"
          style={{
            padding: "7px 7px 20px 7px",
            background: "#FFFFFF",
            border: "1px solid #E8E4DC",
            boxShadow: "1px 2px 0 rgba(26,26,24,0.08)",
            transform: `rotate(${i % 2 === 0 ? -2 : 1.5}deg)`,
            width: 96,
          }}
        >
          <div className="h-[84px] w-full overflow-hidden bg-[#F2F0EC]">
            {coverUrl(post) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl(post)!} alt="" className="h-full w-full" style={{ objectFit: imageFit }} />
            )}
          </div>
          <div className="mt-1.5 text-center text-[9px]" style={{ color: "#A8A29A" }}>{fmtDate(post.date)}</div>
        </a>
      ))}
    </div>
  );
}

const POSTIT_COLORS = ["#F6F1DC", "#E9F0F5", "#F5E9EE", "#E9F5EC"];
const POSTIT_TEXT = ["#8A7638", "#4A6C84", "#8A4A5E", "#4A8A5E"];

/** 꾸미기 · 포스트잇 — 짧은 메모나 서사 조각. */
function PostitTemplate({ posts }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  return (
    <div className="flex flex-wrap items-start justify-center gap-3 overflow-hidden">
      {posts.map((post, i) => (
        <a
          key={post.id}
          href={`/posts/${post.id}`}
          className="block h-24 w-24 p-2.5 text-[11px] leading-snug no-underline"
          style={{ backgroundColor: POSTIT_COLORS[i % 4], color: POSTIT_TEXT[i % 4], transform: `rotate(${i % 2 === 0 ? -2 : 2}deg)` }}
        >
          <div className="text-[10px] opacity-80">{fmtDate(post.date)}</div>
          <div className="mt-1.5 line-clamp-3">{titleText(post)}</div>
        </a>
      ))}
    </div>
  );
}

/** 꾸미기 · 필름 스트립 — 가로로 훑어보는 이미지 띠. */
function FilmstripTemplate({ posts, imageFit = "cover" }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  return (
    <div className="overflow-hidden rounded-sm p-2.5" style={{ backgroundColor: "#22201D" }}>
      <div className="grid grid-flow-col gap-2 overflow-x-auto" style={{ gridAutoColumns: "72px" }}>
        {posts.map((post) => (
          <a key={post.id} href={`/posts/${post.id}`} className="block bg-[#171614] p-1">
            <div className="h-16 w-full overflow-hidden bg-[#35322D]">
              {coverUrl(post) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl(post)!} alt="" className="h-full w-full" style={{ objectFit: imageFit }} />
              )}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

/** 꾸미기 · 영수증 — 좁고 긴 자리에 끼워 넣기. */
function ReceiptTemplate({ posts }: ViewTemplateProps) {
  return (
    <div className="mx-auto overflow-hidden border border-dashed p-3.5" style={{ borderColor: "#DCD8D0", backgroundColor: "#FBFAF8", maxWidth: 220 }}>
      <div className="text-center text-[9px] tracking-widest" style={{ color: "#A8A29A" }}>RECENT</div>
      <div className="mt-2.5 flex flex-col gap-2 border-t border-dashed pt-2.5" style={{ borderColor: "#DCD8D0" }}>
        {posts.length === 0 && <EmptyState />}
        {posts.map((post) => (
          <a key={post.id} href={`/posts/${post.id}`} className="flex gap-2 text-[10px] no-underline">
            <span style={{ color: "#A8A29A" }}>{fmtDate(post.date)}</span>
            <span className="flex-grow truncate" style={{ color: "#4A4640" }}>{titleText(post)}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

const SPINE_COLORS = ["#6B5BA6", "#8A7CB8", "#A79AC9", "#7E6FAF", "#9C8EC2"];

/**
 * 꾸미기 · 책장 — 시리즈를 순서대로. 책등이 좁아서 제목이 다 안 들어가니, 위젯 크기와 상관없이
 * 항상 5자까지만·10px 고정 크기로 세로로 적는다(칸이 커져도 글자가 같이 커지지 않는다).
 */
function BookshelfTemplate({ posts }: ViewTemplateProps) {
  if (posts.length === 0) return <EmptyState />;
  return (
    <div className="flex items-end justify-center gap-1.5 overflow-hidden border-b-4 pb-2" style={{ borderColor: "#D8CDBC" }}>
      {posts.map((post, i) => (
        <a
          key={post.id}
          href={`/posts/${post.id}`}
          title={titleText(post)}
          className="flex justify-center overflow-hidden pt-1.5"
          style={{ width: 20 + (i % 3) * 3, height: 70 + (i % 4) * 6, backgroundColor: SPINE_COLORS[i % SPINE_COLORS.length] }}
        >
          <span
            className="whitespace-nowrap"
            style={{ writingMode: "vertical-rl", fontSize: 10, lineHeight: 1.15, color: "rgba(255,255,255,0.92)" }}
          >
            {(post.title || "(제목 없음)").slice(0, 5)}
          </span>
        </a>
      ))}
    </div>
  );
}

/** 꾸미기 · 편지지 — 글 위주 기록에. */
function LetterTemplate({ posts }: ViewTemplateProps) {
  return (
    <div className="overflow-hidden border p-4" style={{ borderColor: "#EFEBE2", backgroundColor: "#FCFBF8" }}>
      <div className="flex flex-col gap-3">
        {posts.length === 0 && <EmptyState />}
        {posts.map((post, i) => (
          <div key={post.id}>
            <a href={`/posts/${post.id}`} className="text-[12px] no-underline" style={{ color: "#4A4640" }}>
              {titleText(post)}
            </a>
            {i < posts.length - 1 && <div className="mt-3 h-px" style={{ backgroundColor: "#EFEBE2" }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

export interface ViewTemplateDef {
  id: ViewTemplateId;
  label: string;
  group: "기본" | "꾸미기";
  Component: ComponentType<ViewTemplateProps>;
}

export const VIEW_TEMPLATE_LIST: ViewTemplateDef[] = [
  { id: "list", label: "리스트", group: "기본", Component: ListTemplate },
  { id: "gallery", label: "갤러리", group: "기본", Component: GalleryTemplate },
  { id: "timelineVertical", label: "세로 연표", group: "기본", Component: TimelineVerticalTemplate },
  { id: "timelineHorizontal", label: "가로 연표", group: "기본", Component: TimelineHorizontalTemplate },
  { id: "calendar", label: "캘린더", group: "기본", Component: CalendarTemplate },
  { id: "card", label: "카드", group: "기본", Component: CardTemplate },
  { id: "polaroid", label: "폴라로이드", group: "꾸미기", Component: PolaroidTemplate },
  { id: "postit", label: "포스트잇", group: "꾸미기", Component: PostitTemplate },
  { id: "filmstrip", label: "필름 스트립", group: "꾸미기", Component: FilmstripTemplate },
  { id: "receipt", label: "영수증", group: "꾸미기", Component: ReceiptTemplate },
  { id: "bookshelf", label: "책장", group: "꾸미기", Component: BookshelfTemplate },
  { id: "letter", label: "편지지", group: "꾸미기", Component: LetterTemplate },
];

export const VIEW_TEMPLATE_MAP: Record<ViewTemplateId, ViewTemplateDef> = Object.fromEntries(
  VIEW_TEMPLATE_LIST.map((t) => [t.id, t]),
) as Record<ViewTemplateId, ViewTemplateDef>;
