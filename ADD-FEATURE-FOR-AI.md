# 페어 아카이브 기능 추가 안내서 (AI용)

이 문서는 **AI가 읽는 안내서**예요. 페어 아카이브(밀키트로 설치한 개인 사이트)에
새 위젯·새 페이지 모양·새 테마 항목 같은 **기능을 더하고 싶을 때**, AI가 이 문서를 따라 만들어 줍니다.
색·글꼴·배치처럼 이미 있는 기능으로 꾸미는 건 `CUSTOMIZE-FOR-AI.md`가 먼저예요(코드가 필요 없는 경우가 많아요).

---

## 0. AI에게: 먼저 지킬 것

1. **상대는 개발자가 아니다.** 쉬운 한국어로 설명하고, 전문 용어에는 한 줄 풀이를 붙인다. 무엇을 바꿨는지는 "화면에서 무엇이 달라지는지"로 말한다.
2. **이미 있는 기능으로 되는지 먼저 확인한다.** 위젯 22종, 페이지 타입 5종, 테마 항목, 커스텀 CSS로 되는 일이면 그쪽을 안내한다(`CUSTOMIZE-FOR-AI.md`).
3. **코드를 고치기 전에 이 저장소의 `CLAUDE.md`를 읽는다.** 원래 사이트의 규칙과 문서 읽는 순서가 있다. 이 문서와 다르면 `CLAUDE.md`가 기준이다.
4. **비밀값을 채팅에 붙여넣게 하지 않는다.** 새 비밀값이 필요한 기능이면, 사용자가 클라우드플레어 대시보드 → 내 사이트 → Settings → Variables and Secrets에 **직접** 넣게 안내한다.
5. **새 라이브러리(npm 패키지)는 추가 전에 사용자에게 묻는다.** 왜 필요한지, 없이 하면 어떤지, 사이트 크기에 주는 영향을 쉽게 설명한다.
6. **작게 나눠서** 만든다. 한 번에 기능 하나, 확인 명령이 통과하는 상태로 올린다.
7. 정해지지 않은 것(어떻게 보일지, 누가 볼 수 있을지)은 마음대로 정하지 말고 사용자에게 묻는다.
8. **사이트를 어디에 쓰는지 모르면 먼저 묻는다.** 원래 용도는 AI 캐릭터 채팅 로그·페어(캐릭터 짝)별 서사 보관이지만, 일반 블로그·일기·작품 기록으로 쓰는 사람도 있다.
   용도에 맞게 기능을 제안하고 설명한다(캐릭터 채팅 용도가 아니면 "페어"는 **글 묶음**으로 설명).
   화면 글자에서 "페어"·"캐릭터" 같은 말을 바꾸고 싶어 하면: 코드 안 이름(`pair`, `/pairs/` 주소, 저장된 데이터의 이름)은 **그대로 두고**
   방문자와 편집 화면에 **보이는 글자만** 바꾼다. 주소나 저장 데이터 이름을 바꾸면 이미 꾸민 것·링크가 깨진다.

---

## 1. 작업 환경: 어떻게 고치고 올리나

사이트 코드는 **사용자 자신의 GitHub 저장소**(밀키트를 템플릿으로 복사한 것)에 있다.
그 저장소의 `main`에 올리면 **클라우드플레어가 자동으로 빌드해서 사이트에 올린다**(Workers Builds, 보통 몇 분).
빌드가 실패하면 사이트는 예전 버전 그대로 남는다.

### 기능 추가는 "저장소를 직접 고칠 수 있는 AI"로 하는 것을 권한다
기능 하나에 파일 여러 개를 함께 고쳐야 하고, 올리기 전에 확인 명령을 돌려야 하기 때문이다.
Claude Code 같은 코딩 도구라면: 사용자의 저장소를 받아(clone) 고치고 → 확인 → `main`에 올린다(push).

채팅 AI만 있다면: 파일마다 "바꾼 뒤의 전체 내용"을 주고, 사용자가 GitHub 웹에서 그 파일의 연필(Edit) → 붙여넣기 → **Commit changes**를 하게 한다.
이 경우 확인 명령을 못 돌리므로, 올린 뒤 클라우드플레어의 빌드 결과(Deployments → View build)를 보고 에러가 나면 그 줄을 받아 고친다.
고칠 파일이 3개 넘게 늘어나면 코딩 도구를 쓰자고 권한다.

### 확인 명령 (올리기 전에 전부 통과)
```bash
npm install
```
```bash
npm run lint && npm run typecheck && npm test && npm run build:cf
```
- `lint` 코드 규칙 / `typecheck` 타입(자료 모양) 검사 / `test` 자동 테스트 / `build:cf` 클라우드플레어용 빌드.
- 화면을 직접 보려면 `npm run preview`(내 컴퓨터에서 클라우드플레어처럼 실행). 비밀값 파일 `.dev.vars`가 필요한데,
  **사용자가 직접 만들게 하고 AI는 그 내용을 받지 않는다.** preview는 진짜 노션·Supabase에 연결되니 거기서 저장하면 실제 데이터가 바뀐다.
- `.env` 파일에는 비밀값을 넣지 않는다(빌드 때 사이트 코드 안에 들어가 버린다).

### 되돌리기
새 버전이 이상하면 클라우드플레어 대시보드 → Workers & Pages → 내 사이트 → **Deployments**에서 예전 버전으로 **Rollback**.
그다음 코드를 원래대로 고쳐 올린다(안 그러면 다음 배포 때 다시 그 코드가 올라간다).

---

## 2. 만드는 순서 (6단계)

1. **기획 메모** — 무엇을, 왜, 화면에서 어떻게 보이는지 짧게 적는다. 사용자에게 보여 주고 맞는지 확인받는다. 길어지면 `docs/features/<이름>.md`로 남긴다.
2. **데이터 모양** — 무엇을 어디에 저장하는지 정한다(꾸미기 데이터 / 노션에서 가져오는 값 / 새 표).
3. **확장 지점 확인** — 아래 4장의 표에서 고칠 곳을 찾는다. 자세한 코드 지도는 `docs/ARCHITECTURE.md`(4장이 확장 지점).
4. **구현** — 비슷한 기존 기능 하나를 골라 그 모양을 따라 만든다.
5. **확인** — 1장의 확인 명령 + (되면) preview로 화면 확인. 휴대폰 폭(640px 미만)도 본다.
6. **문서 같이 고치기** — 구조가 바뀌면 `docs/ARCHITECTURE.md`, 결정을 했으면 `docs/DECISIONS.md` 맨 위에 한 줄.

---

## 3. 절대 지킬 것 (어기면 사이트가 위험해지거나 무료 한도를 넘는다)

**보안**
- 비밀값은 클라우드플레어 Secret으로만. 코드·로그·`wrangler.jsonc`·`.env`·커밋에 남기지 않는다. `NEXT_PUBLIC_` 접두어 금지(브라우저로 새어 나간다).
- **비공개·비밀번호 글은 반드시 잠근다.** 글 본문과 링크 미리보기 정보(`postMetadata`) 둘 다(`src/app/_views/post.tsx`). 공개 범위가 비어 있으면 비공개로 본다.
  새 위젯·목록이 글 제목·본문·사진을 보여준다면, 방문자 권한(`readVisitorAccess`, `src/lib/auth/access.ts`)에 맞는 글만 보이는지 확인한다.
- 관리자만 쓰는 API(`src/app/api/admin/...`)는 처리 함수 맨 위에 `const denied = await denyUnlessAdmin(); if (denied) return denied;`,
  관리자 페이지는 `await requireAdminPage();`(`src/lib/auth/guard.ts`). 빠뜨리면 `npm test`가 실패한다.
- 방문자가 쓰는 API(예: 방명록)는 받은 값을 검사하고 길이를 자르고, 도배를 막는다(`src/lib/storage/rate-limit.ts`, `src/app/api/guestbook` 참고).
- 노션 HTML 블록·사용자 입력 HTML은 `<iframe sandbox="" srcdoc>`로 격리된 채로 둔다. 읽는 면에 HTML을 그대로 넣지 않는다.

**데이터**
- **동기화는 아무것도 지우지 않는다.** 노션에서 사라진 것은 `hidden` 표시만 한다. 동기화는 꾸미기 데이터(Supabase `decor`)를 건드리지 않는다.
- **이미 저장된 꾸미기는 새 코드에서도 그대로 읽혀야 한다.** 저장 모양을 바꿀 때는 필드를 지우거나 이름을 바꾸지 말고 새 필드를 "없어도 되는 값"(optional)으로 더한다.
  옛 모양을 새 모양으로 바꿔야 하면 `src/lib/layout/document.ts` 맨 위 설명대로 한다(`LAYOUT_VERSION`을 올리고 `normalizeLayoutDocument`에서 옛 모양을 바꿔 읽기).
- 저장소 읽기·쓰기(R2·Supabase)는 `src/lib/storage/`의 함수로만 한다(테스트가 확인). 사진 주소는 `fileUrl(경로)`로만 만든다(`src/config/paths.ts`).
- 노션 이미지 주소는 1시간 뒤 만료된다. 노션 사진을 새로 다루면 동기화 때 사진 저장소로 복사한다(`src/lib/storage/assets.ts`의 `saveAsset`).
- 노션 속성 이름은 코드에 박지 않고 `src/config/notion.ts`에 적는다.

**클라우드플레어 무료 플랜**
- **노션 API는 방문자가 페이지를 열 때 부르지 않는다.** 동기화 때만 읽어서 R2·Supabase에 저장해 두고, 화면은 저장된 것을 보여준다.
- 요청 하나당 **바깥 호출 50번**이 한도다. 서버 코드에서 바깥 주소를 부를 때는 `fetch` 대신 `countedFetch`(`src/lib/hosting/subrequests.ts`)를 쓴다(테스트가 확인).
  동기화에 일을 더하면 예산 안에서 하고, 못 끝낸 건 다음 번에 이어서 하게 만든다(`src/lib/sync/run-sync.ts`의 방식을 따른다).
- 요청 하나당 **CPU 시간 10ms**(계산 시간)가 한도다. 방문자 요청에서 무거운 계산(큰 이미지 처리, 큰 데이터 정렬 반복)을 하지 않는다.
- 사이트 코드 크기 한도는 압축해서 3MB(지금 약 1.5MB). 큰 라이브러리는 피한다. `build:cf` 결과의 크기를 확인한다.
- 파일 시스템(`fs`)이나 프로그램 실행처럼 서버 컴퓨터를 전제로 한 Node 기능은 쓰지 않는다.

**화면**
- **도구 UI**(편집 화면·관리자)는 `docs/DESIGN.md`를 따르고, 부품은 `src/components/tool/`(DaisyUI 전용 테마)을 쓴다. 화면마다 class를 따로 조합하지 않는다.
- **읽는 면**(홈·페어·글)은 DaisyUI를 쓰지 않고 테마 변수(`--pa-*`)만 쓴다. 그래야 사용자의 테마·커스텀 CSS가 새 기능에도 입혀진다.
  새로 만든 화면 요소에는 `pa-`로 시작하는 class 이름표를 붙이고, 커스텀 CSS에서 쓸 만하면 `src/lib/skin/ai-guide.ts`의 이름표 목록에 더한다.
- 방문자 화면이 불러오는 파일에 편집용 코드를 넣지 않는다(위젯 설정 폼은 `components/widgets/forms/`, 페이지 타입 편집 부품은 `components/editor/page-types/`).
- 끌기·크기·회전은 `react-moveable`, 도구 부품은 DaisyUI — 설치된 라이브러리를 먼저 쓴다.

---

## 4. 만들고 싶은 것별 고칠 곳

경로는 모두 `src/` 아래. 등록을 빠뜨리면 대부분 `npm run typecheck`가 실패해서 알려준다.

### 새 위젯
1. `lib/layout/types.ts`의 `WIDGET_TYPES`에 이름 추가
2. `components/widgets/<이름>Widget.tsx` — 방문자에게 보이는 그림 + 설정 타입
3. `components/widgets/forms/<이름>Form.tsx` — 편집 모드의 설정 폼(도구 부품 사용)
4. 등록 세 곳: `lib/widgets/catalog.ts`(이름표·기본 크기·처음 설정) / `components/widgets/renderers.tsx` / `components/widgets/forms.tsx`
5. `lib/widgets/picker-groups.ts` — "위젯 추가" 목록의 어느 묶음에 넣을지
- 기본 크기·처음 설정은 **catalog에만** 둔다("use client" 파일의 값은 서버가 못 읽는다).
- 비슷한 위젯을 하나 골라 그대로 따라 하면 쉽다(예: 단순한 건 `QuoteWidget`, 이미지가 있는 건 `PhotoWidget`, 글을 보여주는 건 `PostListWidget`).

### 새 페이지 타입 (홈·페어의 페이지 모양)
1. `lib/layout/types.ts`의 `PAGE_TYPES`에 이름 + 설정 타입(`PageLayout`에 칸 추가)
2. `lib/layout/<타입>.ts` — 기본값·칸 계산
3. 등록 세 곳: `lib/layout/page-types.ts` / `components/canvas/page-type-views.tsx` / `components/editor/page-types/index.tsx`
4. 그 타입이 쓰는 화면 부품, 5. `docs/features/page-types.md`에 설명 추가

### 새 테마 항목 (테마 편집에 칸 하나 더)
`lib/layout/types.ts`의 `ThemeOverrides` + `lib/layout/merge-theme.ts`(물려받기: 글이 페어를 따르는 규칙) + `lib/layout/theme-vars.ts`(CSS 변수 `--pa-*`)
+ `components/editor/ThemeEditorScreen.tsx` + (자주 쓰면) `ThemeTab.tsx` + `lib/skin/ai-guide.ts`(커스텀 CSS 안내에 변수 추가).
프리셋마다 기본값이 필요하면 `config/preset-styles.ts`.

### 새 페이지 장식 (커서·틀·인트로 같은 것)
위의 테마 항목 + `components/effects/*` + `app/_views/PageShell.tsx` 한 곳.

### 새 스타일 프리셋
`config/presets.ts`(목록·이름) + `config/preset-styles.ts`(값). 프리셋 이름으로 분기하는 곳은 타입 검사가 알려준다.

### 노션의 새 블록 종류 그리기
`lib/sync/normalize-blocks.ts`(동기화 때 저장할 모양으로 바꾸기) + `components/post/BlockRenderer.tsx` + `components/post/blocks/*`.
노션 이미지가 들어 있으면 동기화 때 복사(`saveAsset`)한다. 기존 글에 반영하려면 그 글이 노션에서 고쳐진 뒤 동기화되어야 한다.

### 노션의 새 속성(칸) 가져오기
`config/notion.ts`(속성 이름 매핑) + `lib/notion/pairs.ts`·`posts.ts` + `lib/notion/types.ts` + `docs/DEV-SPEC.md` 2장.
사용자의 노션 DB에도 같은 이름의 속성을 만들게 안내한다. 노션 쪽 이름이 다르면 코드 대신 `config/notion.ts`만 고친다.

### 사이트에 새로 저장하는 데이터 (설정·목록 등)
`lib/decor.ts`의 `DecorScope`와 읽기·쓰기 함수 + `app/api/admin/<이름>/route.ts`(맨 위 `denyUnlessAdmin()` + 받은 값 검사).
저장 후 방문자 화면을 새로 만들게 `refreshPublicPages()`(`lib/cache/pages.ts`)를 부른다(꾸미기 저장 함수는 이미 부른다).
매일 백업에 들어가는지 확인한다(`lib/storage/supabase-backup.ts`).

### Supabase에 새 표가 꼭 필요할 때
가능하면 기존 `decor` 표에 새 `scope`로 넣는다(위 항목). 그래도 새 표가 필요하면:
`supabase/schema.sql`에 만드는 SQL을 더하고 **RLS를 켠다**(서버의 비밀 열쇠로만 읽고 쓴다). 읽기·쓰기 함수는 `lib/storage/`에.
**이미 설치한 사이트는 표가 자동으로 생기지 않는다** — 사용자에게 Supabase → SQL Editor에서 그 SQL만 실행하게 안내한다.

### 새 관리자 화면·설정 입력칸
화면 바깥 틀은 `ToolRoot`, 버튼·고르기·입력칸·체크·슬라이더는 `components/tool/` 부품. 필요한 부품이 없으면 DaisyUI로 `components/tool/`에 새로 만든다.

### 새 환경 설정값
- 비밀이 아닌 값: `wrangler.jsonc`의 `vars`에 빈 값으로 추가하고 사용자가 채우게 한다. 코드에서는 `process.env.이름`.
- 비밀값: 코드에서는 `process.env.이름`으로 읽고, 사용자가 클라우드플레어 Secrets에 직접 넣게 안내한다. `SETUP-FOR-AI.md`의 비밀값 표에도 추가한다.

---

## 5. 다 만든 뒤 사용자에게 알려줄 것
- 화면에서 무엇이 생겼고 어디서 쓰는지(예: "편집 모드 → 스티커·위젯 → '꾸밈' 묶음에 ○○ 위젯이 생겼어요").
- 사용자가 직접 해야 할 일이 있으면 순서대로(노션 속성 추가, Supabase SQL 실행, 클라우드플레어 비밀값 넣기, 동기화 한 번 누르기 등).
- 클라우드플레어 빌드가 끝났는지 보는 법(Deployments), 이상하면 되돌리는 법(Rollback).
- 이 저장소는 원본 밀키트의 **복사본**이라, 원본이 나중에 바뀌어도 자동으로 따라오지 않는다. 만든 기능은 이 사람 저장소에만 있다.
