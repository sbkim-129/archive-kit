import type { LayoutItem, PageLayout } from "@/lib/layout/types";
import type { WidgetDataContext } from "@/lib/widgets/types";
import type { MyTemplates } from "../MyTemplateBar";
import type { useSlotEditing } from "../use-slot-editing";

/** 페이지 타입별 편집 화면 부품이 함께 쓰는 것(리팩토링 R3). */

/** "페이지 레이아웃" 칸 안의 타입별 설정 묶음이 받는 것. */
export interface PageTypeSettingsProps {
  pageLayout: PageLayout | undefined;
  onChange: (next: PageLayout) => void;
  /** 지금 편집 중인 탭(다이어리에서는 장). 장·탭마다 따로인 설정(면 배치, 그룹)에 쓴다. */
  currentTabId: string;
  currentTabLabel: string;
  /** "내 템플릿"(직접 짠 칸 모양) 목록과 저장(useMyTemplates). */
  myTemplates: MyTemplates;
}

/** 미리보기 캔버스 위에 까는 타입별 칸 층(편집용)이 받는 것. */
export interface PageTypeOverlayProps {
  pageLayout: PageLayout | undefined;
  /** 페이지 레이아웃 설정을 고친다(되돌리기 기록에 들어간다). */
  onLayoutChange: (update: (layout: PageLayout | undefined) => PageLayout) => void;
  currentTabId: string;
  /** 지금 탭이 몇 번째인지(0부터). */
  tabIndex: number;
  /** 지금 탭의 아이템 전부. */
  items: LayoutItem[];
  /** 칸 넣기·꺼내기·순서 같은 칸 편집 동작(useSlotEditing). */
  slots: ReturnType<typeof useSlotEditing>;
  widgetData: WidgetDataContext;
  selectedId: string | null;
  selectedIds: string[];
  onSelect: (id: string | null, shiftKey?: boolean) => void;
  /** 한 화면 바탕화면 "창" 제목 줄 기본 글(페이지 제목). */
  windowTitle: string;
}
