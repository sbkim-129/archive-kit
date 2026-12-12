# 페어 아카이브 밀키트

노션에 쓴 글을 가져와 백업하고, 글 묶음(페어)별로 다이어리처럼 꾸며서 보여주는 **개인용** 블로그를
친구들이 각자 설치해 쓰는 꾸러미. 호스팅은 **클라우드플레어 Workers**(무료 플랜 기준). 친구는 이 저장소를 템플릿으로 자기 GitHub에 복사하고, 클라우드플레어가 그 저장소를 빌드·배포한다(Workers Builds).

## 설치를 돕는 중이라면
`SETUP-FOR-AI.md`만 따라가면 된다. 코드를 고칠 필요는 없다.

## 설치한 사람을 돕는 중이라면
- 꾸미기(테마·위젯·커스텀 CSS·글꼴 추가): `CUSTOMIZE-FOR-AI.md`
- 새 기능 만들기(위젯·페이지 타입·테마 항목·노션 블록 등): `ADD-FEATURE-FOR-AI.md`

## 코드를 고친다면 먼저 읽을 것
1. `docs/ARCHITECTURE.md` — 코드 지도. 7장이 클라우드플레어에 묶인 부분
2. `docs/DEV-SPEC.md` — 원래 사이트의 원칙과 큰 결정(맨 위 "밀키트 안내" 표대로 바꿔 읽는다)
3. `docs/DECISIONS.md` — 밀키트의 날짜별 결정과 이유. 새 결정은 맨 위에 한 줄 더한다
4. `docs/features/` — 기능별 기획(`friend-kit.md`: 밀키트를 만든 과정), `docs/DESIGN.md` — 도구 UI(편집·관리자) 디자인 규칙

## 지켜야 할 것
- 노션 API는 **방문자 요청마다 호출하지 않는다.** 동기화 때만 읽고 저장해 둔 것(R2·Supabase)을 보여준다.
- 동기화는 **아무것도 삭제하지 않는다.** `hidden` 표시만 한다. 동기화는 꾸미기 데이터(Supabase `decor`)를 건드리지 않는다.
- **비공개·비밀번호 글의 페이지(본문)는 반드시 잠근다.** 공개 범위가 비어 있으면 비공개. 글 본문 JSON과 백업은 R2(비공개)에 둔다.
  사진은 Supabase 공개 저장소(`site-files`)에 두고 `/api/file/<경로>`를 rewrites로 이어준다(경로를 아는 사람만 열 수 있다).
- 노션 이미지 URL은 1시간 뒤 만료된다. 동기화 때 반드시 사진 저장소에 복사한다(`lib/storage/assets.ts`의 saveAsset).
- **클라우드플레어 무료 플랜은 요청 하나당 바깥 호출 50번이 한도다.** 서버 코드의 바깥 호출은 `countedFetch`
  (`lib/hosting/subrequests.ts`)로 하고, 동기화는 예산 안에서 일하고 남은 일은 다음 번에 이어서 한다(테스트가 확인).
- HTML 블록은 `<iframe sandbox="" srcdoc>` + CSP로 완전 격리한다.
- 비밀값은 클라우드플레어 Secret으로만 다룬다. 코드·로그·`wrangler.jsonc`·`.env`(빌드 때 코드에 들어간다)에 남기지 않는다. `NEXT_PUBLIC_` 접두어 금지.
- 비밀 아닌 설정값은 `wrangler.jsonc`의 `vars` 한 곳에 둔다(사이트가 돌 때 환경변수로 들어가고, 빌드 때는 `lib/hosting/wrangler-vars.ts`로 읽는다).
- 노션 속성 이름은 코드에 박지 말고 `src/config/notion.ts`에 매핑한다. 노션 DB 주소는 환경변수.
- 저장소(노션·R2·Supabase) 읽기/쓰기는 함수로 감싼다(`lib/storage/`). Supabase 표는 RLS를 켜고 서버의 비밀 열쇠로만 접근한다.
- 도구 UI(편집 화면·관리자)는 DESIGN.md와 DaisyUI(전용 테마)로, 읽는 면은 테마 변수(`--pa-*`)로 만든다.
- 재사용 부품은 설치된 라이브러리를 먼저 쓴다(도구 UI → DaisyUI, 끌기·크기·회전 → react-moveable). 새 라이브러리 추가는 먼저 묻는다.

## 작업 방식
- 사용자는 개발자가 아니다. 설명은 쉬운 한국어로, 전문 용어에는 한 줄 풀이를 붙인다.
- 작게 나눠서 만들고, 매번 `npm run build`·`npm run lint`·`npm run typecheck`·`npm test`가 통과하는지 확인한다.
  클라우드플레어 쪽은 `npm run build:cf`(빌드)·`npm run preview`(내 컴퓨터에서 실행)로 확인한다.
- 문서와 코드가 다른 걸 발견하면 바로 고친다. 구조가 바뀌면 `docs/ARCHITECTURE.md`, 결정을 하면 `docs/DECISIONS.md`.
