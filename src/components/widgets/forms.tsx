import type { ComponentType } from "react";
import type { WidgetType } from "@/lib/layout/types";
import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { PairProfileConfigForm } from "./forms/PairProfileForm";
import { DdayConfigForm } from "./forms/DdayForm";
import { QuoteConfigForm } from "./forms/QuoteForm";
import { CalendarConfigForm } from "./forms/CalendarForm";
import { NoteConfigForm } from "./forms/NoteForm";
import { GuestbookConfigForm } from "./forms/GuestbookForm";
import { HomeIntroConfigForm } from "./forms/HomeIntroForm";
import { HomePairListConfigForm } from "./forms/HomePairListForm";
import { CoverImageConfigForm } from "./forms/CoverImageForm";
import { CodeConfigForm } from "./forms/CodeForm";
import { MemoryPostConfigForm } from "./forms/MemoryPostForm";
import { StatsConfigForm } from "./forms/StatsForm";
import { TagCloudConfigForm } from "./forms/TagCloudForm";
import { CoverCollageConfigForm } from "./forms/CoverCollageForm";
import { TextBoxConfigForm } from "./forms/TextBoxForm";
import { DividerConfigForm } from "./forms/DividerForm";
import { YouTubeEmbedConfigForm } from "./forms/YouTubeEmbedForm";
import { MusicPlayerConfigForm } from "./forms/MusicPlayerForm";
import { TimelineConfigForm } from "./forms/TimelineForm";
import { ButtonConfigForm } from "./forms/ButtonForm";
import { PhotoConfigForm } from "./forms/PhotoForm";
import { PostListConfigForm } from "./forms/PostListForm";

/**
 * 위젯 설정 폼 등록부(리팩토링 R4): 위젯 타입 → 편집 화면 오른쪽 패널의 설정 폼. 편집 화면(StickerTab)에서만 불러온다.
 */
export type WidgetForm = ComponentType<WidgetConfigFormProps>;

function form<Config>(component: ComponentType<WidgetConfigFormProps<Config>>): WidgetForm {
  return component as unknown as WidgetForm;
}

export const WIDGET_FORMS: Record<WidgetType, WidgetForm> = {
  pairProfile: form(PairProfileConfigForm),
  dday: form(DdayConfigForm),
  quote: form(QuoteConfigForm),
  calendar: form(CalendarConfigForm),
  note: form(NoteConfigForm),
  guestbook: form(GuestbookConfigForm),
  homeIntro: form(HomeIntroConfigForm),
  homePairList: form(HomePairListConfigForm),
  coverImage: form(CoverImageConfigForm),
  code: form(CodeConfigForm),
  memoryPost: form(MemoryPostConfigForm),
  stats: form(StatsConfigForm),
  tagCloud: form(TagCloudConfigForm),
  coverCollage: form(CoverCollageConfigForm),
  textBox: form(TextBoxConfigForm),
  divider: form(DividerConfigForm),
  youtubeEmbed: form(YouTubeEmbedConfigForm),
  musicPlayer: form(MusicPlayerConfigForm),
  timeline: form(TimelineConfigForm),
  button: form(ButtonConfigForm),
  photo: form(PhotoConfigForm),
  postList: form(PostListConfigForm),
};
