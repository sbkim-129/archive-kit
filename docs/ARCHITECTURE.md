# 코드 지도 (ARCHITECTURE)

"이 기능은 어느 파일에 있고, 새 것을 더하려면 어디를 고치나"를 찾는 문서. 원칙과 결정은 [`DEV-SPEC.md`](./DEV-SPEC.md),
설치는 [`SETUP-FOR-AI.md`](../SETUP-FOR-AI.md).

**구조가 바뀌는 PR은 이 문서도 같이 고친다.** (2026-11 기준. 리팩토링 R2~R6이 끝나면 4장 "확장 지점"이 짧아진다.)

---

## 1. 데이터가 흐르는 길

```
노션(페어·글·알림 DB)
   │  하루 1번 크론 / 관리자 "지금 동기화"            ← 노션은 이때만 읽는다
   ▼
lib/sync/run-sync.ts ──► 사진: Supabase site-files (lib/storage/assets.ts)
   │
   ├──► R2(비공개): data/index.json(목차) · data/posts/<id>.json(본문) · data/notifications.json · data/backups/{daily,monthly}/<날짜>.json
   └──► 캐시 비우기 + 방문자 페이지 새로 만들기 (lib/cache/pages.ts)

관리자 편집 화면 ──저장──► /api/admin/layout 등 ──► Supabase decor 표 (lib/decor.ts) ──► 캐시 비우기 + 페이지 새로 만들기

방문자 ──► next.config.ts rewrites
            ├─ 쿠키 없음 → /home/public, /pairs/<id>, /posts/<id>   (미리 만들어 CDN에서, revalidate 1시간)
            └─ 관리자·열람자 쿠키 → /live/...                     (요청마다 새로 만듦)
          두 길 모두 app/_views/{home,pair,post}.tsx 하나로 그린다(access 값만 다름)
사진 ──► /api/file/<경로> → rewrites로 Supabase 공개 주소에 연결(클라우드플레어에서는 Worker가 넘겨준다 — 사진마다 Worker 요청 1번)
```

## 2. 폴더 지도

| 폴더 | 하는 일 | 핵심 파일 |
|---|---|---|
| `src/config/` | 바뀔 수 있는 값 모음 | `notion.ts`(노션 ID·속성 이름 매핑), `paths.ts`(저장 경로 규칙), `presets.ts`·`preset-styles.ts`(테마 프리셋), `fonts.ts` |
| `src/lib/notion/` | 노션 읽기·변환 | `client.ts`, `queries.ts`(목록·블록 재귀 조회), `pairs.ts`·`posts.ts`(속성 → 사이트 모양), `visibility.ts`(공개 범위), `id.ts`(ID·주소 이름으로 찾기), `types.ts` |
| `src/lib/sync/` | 동기화 | `run-sync.ts`(전체 순서 — 글은 3개씩 동시에), `sync-lock.ts`(한 번에 하나만: `withSyncLock`·`SyncBusyError`), `map-limit.ts`(몇 개씩 동시에 처리), `normalize-blocks.ts`(블록 정리), `block-checkpoint.ts`(긴 글 이어 읽기), `merge-blocks.ts`(사라진 블록은 removed 표시), `copy-image.ts`·`rewrite-html.ts`·`asset-utils.ts`(사진 복사), `link-preview.ts`·`og-meta.ts`(북마크·친구 링크 미리보기), `sync-notifications.ts` |
| `src/lib/storage/` | 저장소 감싸기(교체 가능) | `data-store.ts`(R2 JSON 읽기·쓰기), `files.ts`·`assets.ts`(사진), `supabase.ts`(접속), `decor-store.ts`(decor 표), `guestbook-store.ts`(guestbook 표), `sync-lock-store.ts`(app_meta의 동기화 잠금 줄), `index-cache.ts`·`post-cache.ts`(캐시), `rate-limit.ts`, `supabase-backup.ts`, `retry.ts` |
| `src/lib/decor.ts` | 꾸미기 데이터 읽기·쓰기 입구 | `readLayoutDocument`·`writeLayoutDocument`, 내 템플릿, 페어 주소 이름, 사이트 설정 |
| `src/lib/site-index.ts` | 화면용 목차(목차 + 페어 주소 이름) | `readSiteIndex` |
| `src/lib/auth/` | 로그인 | `token.ts`(서명 쿠키), `session.ts`(관리자·열람자), `guard.ts`(관리자만 쓰는 페이지·API의 확인 함수), `access.ts`(방문자 권한), `login-limit.ts` |
| `src/lib/cache/` | 서버 캐시(Next.js) | `data-cache.ts`(`cachedRead` 읽은 결과 재사용·`clearCache` 비우기), `pages.ts`(`refreshPublicPages` 미리 만든 방문자 페이지 새로 고치기) |
| `src/lib/hosting/` | 호스팅(클라우드플레어)에 묶인 것 | `site-url.ts`(사이트 절대 주소), `cron.ts`(예약 실행 요청 확인), `subrequests.ts`(바깥 호출 세기·한도) |
| `src/lib/render/` | 글 그리기 도우미 | `group-blocks.ts`(연속 이미지 묶기), `html-sandbox.ts`(HTML 격리·CSP), `html-height.ts`, `notion-color.ts`, `block-content.ts` |
| `src/lib/layout/` | 꾸미기 계산(화면 없음) | `types.ts`(모든 꾸미기 타입, `WIDGET_TYPES`·`PAGE_TYPES` 목록), `document.ts`(꾸미기 문서 읽기 정리·저장 검사·버전), `merge-theme.ts`(테마 물려받기), `theme-vars.ts`(CSS 변수), `sticker-position.ts`, `page-tabs.ts`, `page-types.ts`(**페이지 타입 등록부**: 타입별 이름·칸 목록·판 폭 규칙), `page-layout.ts`(고정 영역·칸에 든 아이템 찾기·휴대폰 순서), `editorial.ts`·`diary.ts`·`desktop.ts`·`constellation.ts`(페이지 타입별), `grid-shape.ts`(직접 짠 칸), `slot-place.ts`(칸에 넣기), `my-templates.ts`, `page-decor.ts` |
| `src/lib/widgets/` | 위젯 목록과 도우미(화면 없음) | `catalog.ts`(**위젯 목록**: 타입별 이름·기본 크기·처음 설정·쓸 수 있는 페이지 — 순수 자료라 서버에서도 읽힌다), `types.ts`, `picker-groups.ts`(추가 목록 묶음), `default-layout.ts`(처음 기본 배치), `legacy.ts`(합쳐진 옛 위젯을 읽을 때 새 위젯으로 바꾸기), `view-preset.ts`, `music.ts`·`youtube.ts` |
| `src/lib/notifications/` | 알림 | `store.ts`, `anniversaries.ts`(기념일 자동 알림) |
| `src/lib/guestbook/`, `src/lib/skin/`, `src/lib/pairs/` | 방명록 규칙(입력 다듬기·새 글) / 스킨 CSS 검사·AI 안내문 / 페어 주소 이름 규칙 | |
| `src/app/_views/` | 읽는 면 3종의 실제 화면 | `home.tsx`, `pair.tsx`, `post.tsx` (방문자용·로그인용 페이지가 같이 씀), `PageShell.tsx`(**읽는 면 공통 틀**: 테마 변수·스킨 CSS·장식·파티클·배경·메뉴바 + 사이트 이름·아이콘 도우미) |
| `src/app/` 그 밖 | 주소(라우트) | `home/[variant]`·`pairs/[pairId]`·`posts/[postId]`(방문자), `live/...`(로그인용), `edit/`·`pairs/[pairId]/edit`·`posts/[postId]/edit`(편집기 — 페이지는 재료를 읽어 `PageEditor`·`PostEditor`에 넘기기만 한다), `admin/`(로그인·동기화), `api/`(아래 표) |
| `src/components/post/` | 글 본문 | `BlockRenderer.tsx`(블록 타입 → 렌더러), `RichText.tsx`, `blocks/*`, `PostContentCanvas.tsx`(본문 + 스티커) |
| `src/components/canvas/` | 읽는 면 캔버스(방문자) | `LiveCanvas.tsx`, `TabbedCanvas.tsx`(탭·고정 영역 틀 — 타입마다 다른 부분은 등록부에서), `page-type-views.tsx`(**페이지 타입 방문자 화면 등록부**: 칸 층·판 틀·책 틀), `ItemsLayer.tsx`·`ItemVisual.tsx`(아이템 그리기), `MobileGrid.tsx`, 타입별 `EditorialGrid`·`DiarySpread`/`DiaryBook`·`DesktopBoard`/`DesktopScreen`·`ConstellationWorld`/`ConstellationView`, `CanvasStage.tsx`(편집기에서도 씀) |
| `src/components/tool/` | **도구 UI 공통 부품**(DaisyUI + 전용 테마 "tool") | `ToolRoot`(도구 화면 바깥 틀: `data-theme="tool"`), `Button`(기본·주요·글자·삭제), `ChoiceButton`·`Segmented`(고르는 버튼), `PillTabs`(화면 안 보기 전환 탭), `TextInput`·`Select`·`TextArea`·`Checkbox`·`Range`, `Field`·`CheckField`·`RangeField`(이름표 묶음), `Section`·`SectionTitle`·`Panel`·`Divider`·`Hint`, `cx`·`withDefaults`(class 잇기, 기본 class 빼기). 테마 값과 다듬기 규칙은 `app/globals.css` |
| `src/components/editor/page-types/` | **페이지 타입 편집 화면 등록부** | `index.tsx`(등록부: 설정 묶음·칸 층·넓은 판), `<타입>Settings.tsx`("페이지 레이아웃" 칸의 타입별 설정), `overlays.tsx`(미리보기 위 칸 층), `shared.ts`(공통 props) |
| `src/components/editor/` | 편집 화면 부품(도구 UI) | `PageEditor.tsx`(홈·페어 편집 화면 — 어느 페이지인지는 `target` 값으로), `use-editor-session.ts`(홈·페어·글 편집기 공통: 선택·저장·복사·정렬·캔버스 조작), `EditorChrome.tsx`(안내문·오류·미리보기 전환 등 공통 틀), `Toolbar`, `RightPanel`, `StickerTab`, `ThemeTab`, `ThemeEditorScreen`, `PageLayoutEditor`, 타입별 `*Editor.tsx`, `use-slot-editing.ts`, `useHistory.ts`, `item-clipboard.ts`, `item-arrange.ts`, `layout-ops.ts`, `slot-drag.tsx`, `EditorZoom.tsx` |
| `src/components/widgets/` | 위젯 화면 부품 | `<이름>Widget.tsx`(그리기 + 설정 타입), `renderers.tsx`(**그리기 등록부**: 방문자 화면·편집 미리보기 공용), `forms.tsx`(**설정 폼 등록부**: 편집 화면에서만 불러온다), `forms/<이름>Form.tsx`(위젯별 설정 폼), `forms/fields.tsx`·`ImageFields.tsx`·`ViewFilterFields.tsx`·`PairCardDesignField.tsx`·`PairInfoFields.tsx`·`MusicPlaylistFields.tsx`(폼 공통 입력칸 — 곡 목록 입력칸은 사이트 설정의 메뉴 음악도 같이 쓴다), `shared.tsx`·`image-display.tsx`(그리기 공통), `pair-card.tsx`·`pair-info.tsx`·`PairCardDesigns.tsx`(페어 프로필의 카드·정보 모양), `KindTabList.tsx`(글 목록의 종류 탭 목록), `view-templates/`(글 목록 템플릿 12종) |
| `src/components/effects/` | 페이지 장식 | 배경, 파티클, 인트로, 커서·틀·덮개 |
| `src/components/site/` | 사이트 공통 | `SiteHeader`(메뉴바), 알림·방명록·음악 메뉴, `SkinStyles`(커스텀 CSS), `SkinSafeMode`, `DomGuard`, `ErrorScreen` |

### API 주소

| 주소 | 누가 | 하는 일 |
|---|---|---|
| `/api/sync` | 관리자 | 지금 동기화 |
| `/api/cron/sync` | 클라우드플레어 Cron(`worker.ts`, `CRON_SECRET`) | 6시간마다 동기화(나눠서) |
| `/api/admin/layout` | 관리자 | 홈·페어·글 꾸미기 읽기·저장 |
| `/api/admin/layout-templates`, `site-settings`, `friend-links`, `pair-slug` | 관리자 | 내 템플릿 / 사이트 설정 / 친구 링크 / 페어 주소 이름 |
| `/api/admin/assets` | 관리자 | 스티커 등 사진 올리기·지우기 |
| `/api/admin/posts/[id]/restore` | 관리자 | 숨김 글 복구 |
| `/api/admin/login`·`logout`, `/api/viewer/login` | 누구나(시도 제한) | 관리자 / 비밀번호 글 열람 로그인 |
| `/api/guestbook` | 누구나(도배 방지) | 방명록 |
| `/api/notifications`, `/api/nav-music` | 누구나 | 메뉴바 알림 / 음악 |

## 3. 저장되는 것

| 어디 | 무엇 | 모양 정의 |
|---|---|---|
| R2 `data/index.json` | 페어·글 요약(목차), 마지막 동기화 결과 | `lib/notion/types.ts` `IndexDocument` |
| R2 `data/posts/<id>.json` | 글 본문 블록 | `PostDocument`, `StoredBlock` |
| R2 `data/notifications.json` | 노션 알림 | `lib/notifications/types.ts` |
| R2 `data/backups/daily/<날짜>.json`, `data/backups/monthly/<날짜>.json` | 매일 백업(노션 사본 + Supabase decor·guestbook). 그달 첫 백업은 monthly, 나머지는 daily(daily는 R2 수명 주기 규칙으로 30일 뒤 지우게 안내 — SETUP 4단계). 목차를 저장한 **뒤에** 만든다. 2026-12 전 백업은 `data/backups/<날짜>.json` | `run-sync.ts` `writeDailyBackup` |
| R2 `data/backups/state.json` | 백업을 언제 시도·성공했는지(끊긴 백업이 동기화를 다시 막지 않게) | `run-sync.ts` `BackupState` |
| R2 `data/asset-manifests/<id>.json` | 글마다 이미 옮긴 사진·북마크 미리보기(나눠서 동기화할 때 건너뛰기) | `lib/sync/asset-manifest.ts` |
| R2 `data/block-checkpoints/<id>.json` | 긴 글의 블록을 어디까지 읽었는지(다음 동기화가 이어서 읽기). 다 읽으면 빈 것으로 덮는다 | `lib/sync/block-checkpoint.ts`, `BlockListProgress`(`lib/notion/queries.ts`) |
| Supabase `decor` | `home`·`pair`·`post`(꾸미기), `siteSettings`, `layoutTemplate`, `pairSlugs`. (`viewPreset` 줄은 2026-11에 없앤 뷰 프리셋 기능의 사본 — 사이트는 읽지 않고, 지우지 않았으며 매일 백업에는 담긴다) | `lib/layout/types.ts` `LayoutDocument` 등, 입구는 `lib/decor.ts` |
| Supabase `guestbook`, `rate_limit`, `app_meta` | 방명록 / 시도 횟수 / 내부 기록 | `supabase/schema.sql` |
| Supabase `site-files` | 사진 (`assets/notion/<글>/...`, `assets/covers/...`, `assets/html/...`, `assets/library/...`) | `config/paths.ts` |

꾸미기 데이터 모양을 바꿀 때: **저장된 것을 지우지 말고 읽을 때 새 모양으로 바꿔 읽는다.** 입구는 `lib/layout/document.ts` 하나다.
- 읽기: `normalizeLayoutDocument` — 빠진 칸 채우기, 저장된 적 없으면 기본 배치, 옛 위젯을 새 위젯으로 바꾸기(`lib/widgets/legacy.ts`). 모양을 바꾸면 `LAYOUT_VERSION`을 올리고 여기서 옛 버전을 변환한다.
- 저장: `validateLayoutDocument` — `/api/admin/layout`이 저장 전에 부른다. 아이템 모양·id 중복·위젯 종류·페이지 타입·크기 제한을 검사하고 `version`을 붙인다. 모르는 칸은 지우지 않고 그대로 둔다.

## 4. 확장 지점 — 새 것을 더할 때 고치는 곳 (지금 기준)

| 더하려는 것 | 지금 고치는 곳 | 리팩토링 후 목표 |
|---|---|---|
| 새 위젯 | ① `lib/layout/types.ts`: `WIDGET_TYPES`에 이름 ② `components/widgets/<이름>Widget.tsx`(그리기 + 설정 타입)와 `forms/<이름>Form.tsx`(설정 폼) ③ 등록 세 곳: `lib/widgets/catalog.ts`(이름·기본 크기·처음 설정) / `components/widgets/renderers.tsx` / `components/widgets/forms.tsx` ④ `lib/widgets/picker-groups.ts`("위젯 추가" 목록 묶음). ①만 하고 ③을 빠뜨리면 타입 검사가 실패한다. **설정 폼 코드를 위젯 파일에 넣지 않는다**(방문자에게 편집용 코드가 내려간다). **기본 크기·처음 설정은 catalog에만 둔다**(`"use client"` 파일의 값은 서버가 읽지 못한다) | 같음 (R4-가 완료) |
| 새 페이지 타입 | ① `types.ts`: `PAGE_TYPES`에 이름 + 설정 타입(`PageLayout`에 칸 추가) ② `lib/layout/<타입>.ts`: 기본값·`active<타입>()`·칸 계산 ③ 등록부 세 곳에 항목: `lib/layout/page-types.ts`(이름·칸 목록) / `components/canvas/page-type-views.tsx`(방문자 칸 층·틀) / `components/editor/page-types/index.tsx`(설정 묶음·편집 칸 층) ④ 그 항목이 쓰는 화면 부품 ⑤ `docs/features/page-types.md`. ①만 하고 ③을 빠뜨리면 타입 검사가 실패한다. `TabbedCanvas`·`PageEditor`·`PageLayoutEditor`·`use-slot-editing`은 고칠 필요 없다 | 같음 (R3 완료) |
| 새 테마 항목 | `types.ts` `ThemeOverrides` + `merge-theme.ts`(물려받기) + `theme-vars.ts`(CSS 변수) + `ThemeEditorScreen.tsx` + (필요하면) `ThemeTab.tsx` + `lib/skin/ai-guide.ts` | 같음. 테마 편집 화면은 항목 묶음별 파일로 (R4/R5) |
| 새 페이지 장식 | 위 테마 항목 + `components/effects/*` + `app/_views/PageShell.tsx` 한 곳 | 같음 (R6-나 완료) |
| 새 노션 블록 | `lib/sync/normalize-blocks.ts` + `components/post/BlockRenderer.tsx` + `components/post/blocks/*` | 같음 |
| 새 노션 속성 | `config/notion.ts` + `lib/notion/pairs.ts`·`posts.ts` + `types.ts` + DEV-SPEC 2장 | 같음 |
| 새 사이트 저장 데이터 | `lib/decor.ts`의 `DecorScope`와 읽기·쓰기 함수 + `api/admin/<이름>/route.ts`(맨 위에 `denyUnlessAdmin()` + 받은 값 검사) + 매일 백업 포함 확인 | 같음 |
| 새 도구 화면·설정 입력칸 | 화면 바깥 틀은 `ToolRoot`(`components/tool`). 버튼·고르기·입력칸·체크·슬라이더는 `components/tool` 부품을 쓴다. 필요한 부품이 없으면 DaisyUI 부품으로 `components/tool`에 새로 만들고(다듬을 색·테두리는 `globals.css`의 tool 테마 규칙), 화면에서 class를 직접 조합하지 않는다 | 같음 (R5) |
| 새 관리자 API·페이지 | API는 처리 함수 맨 위에 `const denied = await denyUnlessAdmin(); if (denied) return denied;`, 페이지는 `await requireAdminPage();` (`lib/auth/guard.ts`). `api/admin/` 아래에서 빠뜨리면 `npm test`가 실패한다 | 같음 |

## 5. 확인 도구

**내 컴퓨터에서 미리 보기**: `npm run preview` — 클라우드플레어와 같은 실행 환경을 내 컴퓨터에서 띄운다(R2·D1은 가짜 로컬 저장소, 비밀값은 `.dev.vars`). 노션·Supabase는 진짜에 연결되니 여기서 저장하면 실제 데이터가 바뀐다.

| 명령 | 하는 일 |
|---|---|
| `npm run build` | Next.js 빌드(타입 검사 포함) |
| `npm run build:cf` | 클라우드플레어용 빌드(`.open-next/`) |
| `npm run deploy` | 클라우드플레어용으로 빌드해서 올리기 |
| `npm run lint` | 코드 규칙 검사 |
| `npm run typecheck` | 빌드 없이 타입만 빠르게 검사(`next typegen` 후 `tsc`) |
| `npm test` | 순수 함수 테스트(vitest). 테스트는 함수 옆에 `<이름>.test.ts`, 공용 테스트 재료는 `src/test/fixtures.ts` |

테스트가 있는 곳: 관리자 API의 관리자 확인 여부, 읽는 면이 도구 부품을 안 쓰는지, 저장소·사진 주소·호스팅 경계(`src/test/boundaries.test.ts`), 예약 실행 요청 확인, 방명록 입력 다듬기, 동기화 실행(새 글·고친 글·숨김·사라진 글·백업·잠금·긴 글 이어 읽기·글 하나 실패·커버 실패·백업 실패, 노션·저장소는 가짜로), 블록 이어 읽기, 바깥 링크 사진 실패, 동기화 잠금, 몇 개씩 동시에 처리, 위젯 목록(모든 타입의 기본값·서버에서 읽을 수 있는지·기본 배치), 페이지 타입별 칸 목록·본문 폭, 테마 물려받기, 페이지 탭, 칸 넣기·자동 채우기, 칸 모양, 내 템플릿 검사, 꾸미기 문서 검사, 블록 병합(동기화), 공개 범위.
리팩토링으로 함수를 옮기거나 합칠 때는 테스트가 먼저 있어야 한다.

## 6. 지켜야 할 경계

- **노션은 동기화 때만** 읽는다. 노션 API를 부르는 `lib/notion/client.ts`·`queries.ts`는 `lib/sync`에서만 쓴다(지금 지켜지고 있음).
- **저장소는 감싼 함수로만** 만진다. R2·Supabase 직접 호출은 `lib/storage/` 안에만 둔다(테스트가 확인).
- **사진 주소는 `fileUrl(경로)`로만** 만든다(`config/paths.ts`). `/api/file/` 규칙을 바꿀 일이 생기면 이 함수 한 곳만 고친다(테스트가 확인).
- **Supabase 비밀 열쇠는 서버 코드에서만**(`lib/storage/supabase.ts`). `NEXT_PUBLIC_` 금지.
- **방문자 화면이 불러오는 파일에 편집용 코드를 넣지 않는다**: 위젯 설정 폼은 `components/widgets/forms/`, 페이지 타입 편집 부품은 `components/editor/page-types/`.
- **읽는 면은 `--pa-*` 변수만**, 도구 UI는 `--tool-*`와 DaisyUI 전용 테마만. 도구 UI의 버튼·입력칸은 `components/tool/` 부품을 쓰고 화면마다 class를 따로 조합하지 않는다. 읽는 면 코드(`components/canvas`·`post`·`site`·`effects`·`widgets`(설정 폼 제외))는 이 부품을 불러오지 않는다(테스트가 확인).
- 비공개·비밀번호 글은 `app/_views/post.tsx`에서 본문과 미리보기 정보(`postMetadata`) **둘 다** 잠근다.

## 7. 호스팅(클라우드플레어)에 묶인 것

밀키트는 클라우드플레어 Workers에서 돈다(Next.js를 `@opennextjs/cloudflare`로 바꿔 올린다). 호스팅에 묶인 것은 아래 한 곳씩에만 둔다(테스트가 확인).

| 무엇 | 어디 |
|---|---|
| 클라우드플레어 설정(사이트 이름·R2·D1 연결·예약 시각)과 비밀 아닌 설정값(`vars`) | `wrangler.jsonc` — 설치할 때 고치는 곳은 ①②③. 친구 저장소를 클라우드플레어가 GitHub에서 빌드·배포한다(Workers Builds: 빌드 `npx opennextjs-cloudflare build`, 배포 `npx opennextjs-cloudflare deploy`) |
| 예약 실행 입구(Cron → `/api/cron/sync`) | `worker.ts`의 `scheduled()` + `lib/hosting/cron.ts`(요청 확인) |
| 미리 만든 페이지·서버 캐시 저장(R2)과 "낡음" 표시(D1) | `open-next.config.ts` — 코드 쪽은 그대로 `lib/cache/`(Next.js `unstable_cache`·`revalidateTag`·`revalidatePath`) |
| 동기화 결과 JSON·백업·사진 복사 목록 | `lib/storage/data-store.ts` (R2 `DATA_BUCKET`) |
| 바깥 호출 세기·한도(무료 50번) | `lib/hosting/subrequests.ts`의 `countedFetch` — 노션·Supabase 연결과 사진 내려받기가 이걸로 부른다 |
| 나눠서 동기화(남은 글 수 `stats.remaining`, 나아간 글 수 `stats.progressed`) | `lib/sync/run-sync.ts` + `lib/sync/asset-manifest.ts`(이미 옮긴 사진 건너뛰기) + `lib/sync/block-checkpoint.ts`(읽던 블록부터 이어 읽기) + 관리자 `admin/sync/SyncDashboard.tsx`(0이 될 때까지, 나아가는 동안 다시 부르기) |
| 글 하나의 실패를 나머지와 떼어 놓기 | `run-sync.ts`(`stats.failedPosts`·`stats.warnings`), `copy-image.ts`의 `SourceUnavailableError`(원본이 안 열림 — 바깥 링크 사진만 빼고 계속), 관리자 화면에 표시 |
| 사이트 절대 주소(공유 미리보기 이미지) | `lib/hosting/site-url.ts` (`SITE_URL` 환경변수) |
| 방문자 IP(횟수 제한) | `lib/storage/rate-limit.ts` (`cf-connecting-ip`) |
| 사진 주소·로그인 사용자용 페이지 연결, 응답 머리글 | `next.config.ts`의 `rewrites`·`headers` (빌드 때 `SUPABASE_URL`을 환경변수 또는 `wrangler.jsonc` vars에서 읽는다 — `lib/hosting/wrangler-vars.ts`) |
