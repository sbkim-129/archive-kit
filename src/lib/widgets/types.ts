import type { SyncedPair, SyncedPostSummary } from "@/lib/notion/types";
import type { LayoutScope, WidgetType } from "@/lib/layout/types";

/** 위젯이 화면을 그릴 때 참고할 수 있는 페어·글 데이터. 홈/페어/글 페이지가 각자 채워서 내려준다. */
export interface WidgetDataContext {
  pairs: SyncedPair[];
  posts: SyncedPostSummary[];
  /** 방명록 삭제 버튼 등 관리자 전용 조작을 보여줄지 위젯이 스스로 판단할 때 쓴다. */
  admin: boolean;
  /** 페어 페이지에서만 채워진다. 페어 프로필·글 목록 위젯이 페어를 안 정했을 때 이걸 따른다. */
  currentPairId?: string;
  /** 글 페이지에서만 채워진다. coverImage 위젯이 config.postId를 안 정했을 때 이걸 따른다. */
  currentPostId?: string;
}

export interface WidgetRenderProps<Config = Record<string, unknown>> {
  config: Config;
  data: WidgetDataContext;
  /** 편집 화면의 캔버스에서만 내려온다 — 있으면 위젯이 자기 제목 같은 텍스트를 인라인 편집으로 보여줄 수 있다. */
  onConfigChange?: (patch: Partial<Config>) => void;
}

export interface WidgetConfigFormProps<Config = Record<string, unknown>> {
  config: Config;
  data: WidgetDataContext;
  onChange: (config: Config) => void;
  /** 지금 캔버스에 놓인 이 위젯의 크기(px). 크기를 기준으로 삼는 설정(예: HTML 비율 맞춤)에서 쓴다. */
  itemSize?: { w: number; h: number };
}

/** 위젯 하나의 기본 정보(src/lib/widgets/catalog.ts). 그리는 부품·설정 폼은 components/widgets의 등록부에 따로 있다. */
export interface WidgetMeta<Config = Record<string, unknown>> {
  type: WidgetType;
  label: string;
  defaultSize: { w: number; h: number };
  defaultConfig: Config;
  /** 이 위젯을 "위젯 추가" 목록에 어느 범위에서 보여줄지. */
  availableIn: LayoutScope[];
}
