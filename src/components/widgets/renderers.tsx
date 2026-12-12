import type { ComponentType } from "react";
import type { WidgetType } from "@/lib/layout/types";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import { PairProfileRender } from "./PairProfileWidget";
import { DdayRender } from "./DdayWidget";
import { QuoteRender } from "./QuoteWidget";
import { CalendarRender } from "./CalendarWidget";
import { NoteRender } from "./NoteWidget";
import { GuestbookRender } from "./GuestbookWidget";
import { HomeIntroRender } from "./HomeIntroWidget";
import { HomePairListRender } from "./HomePairListWidget";
import { CoverImageRender } from "./CoverImageWidget";
import { CodeRender } from "./CodeWidget";
import { MemoryPostRender } from "./MemoryPostWidget";
import { StatsRender } from "./StatsWidget";
import { TagCloudRender } from "./TagCloudWidget";
import { CoverCollageRender } from "./CoverCollageWidget";
import { TextBoxRender } from "./TextBoxWidget";
import { DividerRender } from "./DividerWidget";
import { YouTubeEmbedRender } from "./YouTubeEmbedWidget";
import { MusicPlayerRender } from "./MusicPlayerWidget";
import { TimelineRender } from "./TimelineWidget";
import { ButtonRender } from "./ButtonWidget";
import { PhotoRender } from "./PhotoWidget";
import { PostListRender } from "./PostListWidget";

/**
 * 위젯 그리기 등록부(리팩토링 R4): 위젯 타입 → 화면에 그리는 부품. 방문자 화면과 편집 미리보기가 같이 쓴다(ItemVisual).
 * 설정 폼은 여기 넣지 않는다 — 방문자에게 편집용 코드가 내려가지 않게 forms.tsx에 따로 둔다.
 */
export type WidgetRenderer = ComponentType<WidgetRenderProps>;

/** 위젯마다 자기 설정 타입을 쓰는 부품을, 타입 파라미터를 지운 채로 담는다. */
function render<Config>(component: ComponentType<WidgetRenderProps<Config>>): WidgetRenderer {
  return component as unknown as WidgetRenderer;
}

export const WIDGET_RENDERERS: Record<WidgetType, WidgetRenderer> = {
  pairProfile: render(PairProfileRender),
  dday: render(DdayRender),
  quote: render(QuoteRender),
  calendar: render(CalendarRender),
  note: render(NoteRender),
  guestbook: render(GuestbookRender),
  homeIntro: render(HomeIntroRender),
  homePairList: render(HomePairListRender),
  coverImage: render(CoverImageRender),
  code: render(CodeRender),
  memoryPost: render(MemoryPostRender),
  stats: render(StatsRender),
  tagCloud: render(TagCloudRender),
  coverCollage: render(CoverCollageRender),
  textBox: render(TextBoxRender),
  divider: render(DividerRender),
  youtubeEmbed: render(YouTubeEmbedRender),
  musicPlayer: render(MusicPlayerRender),
  timeline: render(TimelineRender),
  button: render(ButtonRender),
  photo: render(PhotoRender),
  postList: render(PostListRender),
};
