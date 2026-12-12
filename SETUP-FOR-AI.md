# 페어 아카이브 밀키트 — AI용 설치 안내서

> 이 문서는 **설치를 돕는 AI**가 읽는 안내서다. 사람은 AI에게 "SETUP-FOR-AI.md 읽고 설치 도와줘"라고만 하면 된다.

## 0. AI에게 — 먼저 읽을 것

- 사용자는 **개발자가 아니다.** 쉬운 한국어로, 한 번에 한 단계씩 안내한다. 전문 용어에는 한 줄 풀이를 붙인다.
  예: "저장소(코드를 담아 두는 GitHub의 폴더)", "배포(사이트를 인터넷에 올리는 것)".
- 설치는 **브라우저만으로** 한다: GitHub · 노션 · Supabase · 클라우드플레어 웹사이트에서 누르고 입력하는 것뿐이다.
  터미널이나 Node.js는 필요 없다. 화면 이름·버튼 위치는 바뀔 수 있으니, 다르면 사용자에게 지금 화면에 보이는 것을 묻고 맞춰 간다.
- 각 단계가 끝날 때마다 **됐는지 확인**하고 넘어간다.
- **비밀값(토큰·비밀번호·열쇠)을 채팅에 붙여넣게 하지 않는다.** 비밀값은 사용자가 클라우드플레어 대시보드의
  Secret 입력칸에 직접 넣는다(6단계). 사용자가 실수로 채팅에 붙여넣었으면, 그 값을 새로 발급받게 안내한다.
- **`wrangler.jsonc`에는 비밀값을 적지 않는다.** 이 파일은 저장소에 그대로 남는다.
- 이 사이트는 **아무것도 지우지 않는다**(노션에서 지운 글은 사이트에서 숨김 표시만). 설치 중에 데이터를 지우는 일을 하지 않는다.

### 전체 그림 (사용자에게 처음에 한 번 설명)

| 서비스 | 하는 일 | 비용 |
|---|---|---|
| GitHub | 내 사이트 코드를 담아 두는 곳(비공개 저장소) | 무료 |
| 노션 | 글·페어를 쓰는 곳. 사이트는 **읽기만** 한다 | 무료 |
| Supabase | 꾸미기·방명록 저장, 사진 보관 | 무료 플랜 |
| 클라우드플레어 | GitHub 코드를 받아 사이트로 올려 두는 곳(Workers), 글 본문·백업 보관(R2), 캐시 표시(D1) | 무료 플랜 |

사이트는 6시간마다 노션을 읽어 와서(동기화) 저장해 두고, 방문자에게는 저장해 둔 것을 보여 준다.
GitHub 저장소의 파일을 고치면 클라우드플레어가 알아서 다시 올린다.

## 1. GitHub: 내 저장소 만들기

1. GitHub 계정이 없으면 만들고 로그인한다.
2. 밀키트 저장소 https://github.com/sbkim-129/archive-kit 를 열고 초록 버튼 **Use this template → Create a new repository**.
3. 저장소 이름은 아무거나(예: `my-archive`), **Private(비공개)** 를 고르고 만든다.
   이제부터 고치는 건 전부 **내 저장소**다(밀키트 원본 저장소가 아니라).

## 2. 노션 준비

### 2-1. 페이지와 DB 만들기

노션에 빈 페이지 하나(예: "페어 아카이브")를 만들고, 그 **안에** 아래 DB 세 개를 만든다(전체 페이지 데이터베이스).
**속성 이름과 종류가 정확히 같아야 한다.** 띄어쓰기도 같아야 한다. 노션에서 기본으로 생기는 "이름" 열은 제목(Title) 속성이다.

> AI가 노션 연결 도구(노션 MCP 등)를 쓸 수 있으면, 사용자 허락을 받고 아래 표대로 직접 만들어 줘도 된다.

**페어 DB**

| 속성 이름 | 종류 | 메모 |
|---|---|---|
| 이름 | 제목(Title) | 페어 이름 |
| 유저 캐릭터 | 텍스트 | |
| 상대 캐릭터 | 텍스트 | |
| 관계 | 텍스트 | |
| 시작일 | 날짜 | D-day 기준. 100일·주년 알림이 자동으로 생긴다 |
| 유저 생일 | 날짜 | |
| 상대 생일 | 날짜 | |
| 키워드 | 다중 선택 | 아무 값이나 |
| 상태 | 선택(Select) | 예: 진행 중 / 완결 / 휴재 |
| 글 | 관계형(Relation) | 글 DB의 "페어"를 만들 때 함께 생긴다(아래) |

**글 DB**

| 속성 이름 | 종류 | 메모 |
|---|---|---|
| 제목 | 제목(Title) | |
| 상태 | 선택(Select) | 값 `작성 중`, `작성 완료`. **`작성 완료`인 글만 사이트로 가져온다.** ⚠️ 노션의 "상태(Status)" 종류가 아니라 **"선택(Select)"** 종류여야 한다 |
| 페어 | 관계형(Relation) | 페어 DB와 연결. "페어 DB에 표시"를 켜고 그쪽 이름을 `글`로 |
| 종류 | 선택 | 예: 채팅 로그 / 서사 / 일러스트 / 상태창 / 잡담 |
| 태그 | 다중 선택 | |
| 날짜 | 날짜 | 글 속 이야기의 날짜 |
| 요약 | 텍스트 | 카드에 보이는 한 줄 |
| 순서 | 숫자 | 시리즈 정렬용 |
| 공개 범위 | 선택 | 값 `비공개`, `공개`, `비밀번호`. **비어 있으면 비공개** |

글의 커버 이미지는 노션 **페이지 커버**를 쓴다(속성 없음).

**알림 DB** (사이트 메뉴바의 🔔)

| 속성 이름 | 종류 | 메모 |
|---|---|---|
| 제목 | 제목(Title) | 정리용 |
| 내용 | 텍스트 | 사이트에 보이는 글 |
| 노출 시간 | 텍스트 | 매일 뜨는 시간, 예 `21:00`(한국 시간) |
| 상태 | 선택 | 값 `보내기`일 때만 사이트에 뜬다 |
| 링크 | URL | 누르면 이동 |

> 속성 이름을 다르게 쓰고 싶으면 `src/config/notion.ts`의 이름만 바꾸면 된다(코드 다른 곳은 안 고쳐도 됨).

### 2-2. 노션 연결(Integration) 만들기

1. https://www.notion.so/profile/integrations → **새 API 통합** → 이름 아무거나(예: "내 아카이브"), 워크스페이스 선택.
2. 기능(Capabilities)은 **콘텐츠 읽기만** 켜도 된다(사이트는 노션에 쓰지 않는다).
3. **내부 통합 시크릿**(`ntn_`으로 시작)이 나온다 → 6단계에서 클라우드플레어에 Secret으로 넣는다. 채팅에 붙여넣지 않는다.
4. 2-1에서 만든 **부모 페이지**를 열고 오른쪽 위 `⋯` → **연결(Connections)** → 방금 만든 통합 추가. (부모에 연결하면 안의 DB 셋 다 읽힌다.)

### 2-3. DB 주소(데이터 소스 ID) 세 개 얻기

각 DB를 열고 `⋯`(또는 DB 이름 옆 메뉴) → **데이터 소스 관리(Manage data sources)** → 데이터 소스의 `⋯` → **데이터 소스 ID 복사**.
페어·글·알림 세 개를 얻어서 5단계에서 `wrangler.jsonc`에 적는다. (비밀값이 아니라서 채팅에 보여 줘도 괜찮다.)

## 3. Supabase 준비

1. 새 프로젝트 만들기. 지역(Region)은 **Northeast Asia (Seoul)** 추천. 데이터베이스 비밀번호는 사이트에서 쓰지 않는다(잘 보관만).
2. 왼쪽 **SQL Editor** → 새 쿼리 → 내 저장소의 `supabase/schema.sql`(GitHub에서 열고 오른쪽 위 복사 버튼) 내용을 전부 붙여넣고 **Run**. "Success"가 나오면 된다.
   (표 4개: decor·app_meta·guestbook·rate_limit. 사진 보관함 `site-files`는 사이트가 처음 사진을 올릴 때 알아서 만든다.)
3. **Project Settings → Data API**(또는 API)에서 **Project URL**(`https://xxxx.supabase.co`)을 복사 → 5단계 `wrangler.jsonc`.
4. **Project Settings → API Keys**에서 **secret 키**(`sb_secret_...`) 또는 예전 방식 **service_role 키**를 복사 → 6단계 Secret.
   이 열쇠는 모든 데이터를 읽고 쓸 수 있다. 절대 채팅·`wrangler.jsonc`에 넣지 않는다. (`anon`·`publishable` 키는 쓰지 않는다.)

## 4. 클라우드플레어: 보관함 만들기

1. https://dash.cloudflare.com 가입·로그인.
2. 왼쪽 메뉴 **R2 Object Storage** → 처음이면 사용 시작(결제 수단 등록을 요구할 수 있다 — 무료 한도(저장 10GB 등) 안이면
   청구되지 않는다고 사용자에게 알려 준다) → **Create bucket** → 이름 `pair-archive-data` → 만들기.
3. 왼쪽 메뉴 **Storage & Databases → D1 SQL Database**(또는 Workers & Pages 아래 D1) → **Create** → 이름 `pair-archive-cache` → 만들기.
   만든 뒤 화면의 **Database ID**(긴 글자)를 복사해 둔다(비밀값 아님).

## 5. GitHub: 설정 파일 하나 고치기 (`wrangler.jsonc`)

내 저장소에서 `wrangler.jsonc` 파일을 열고 연필(✏️ Edit) 버튼. 파일 안 주석에 ①②③이 적혀 있다.

- ① `"name"` — 사이트 이름(영어 소문자·숫자·`-`). 주소가 `https://<이름>.<계정 이름>.workers.dev`가 된다. 남이 짐작하기 어려운 이름이면 더 좋다.
- ② `"database_id"` — 4단계의 D1 Database ID (`REPLACE_WITH_D1_DATABASE_ID` 자리에).
- ③ `"vars"` 안:
  - `SUPABASE_URL` — 3단계의 Project URL
  - `NOTION_PAIR_DB_ID`, `NOTION_POST_DB_ID`, `NOTION_NOTIFICATION_DB_ID` — 2-3단계
  - `SITE_URL` — 지금은 비워 둔다(7단계)

따옴표(`"`)와 쉼표는 지우지 않게 조심한다. **Commit changes**로 저장.
(사용자가 파일 내용을 채팅에 보여 주면 AI가 맞는지 확인해 줄 수 있다 — 이 파일에는 비밀값이 없다.)

## 6. 클라우드플레어: GitHub 저장소 연결해서 배포

1. 대시보드 **Workers & Pages → Create → Workers 탭 → Import a repository**(또는 "Connect to Git").
2. GitHub 계정 연결(클라우드플레어 앱 설치) → 1단계의 **내 저장소**만 허용해도 된다 → 저장소 고르기.
3. 설정:
   - **Project name**: 5단계 ①의 이름과 **똑같이**
   - **Build command**: `npx opennextjs-cloudflare build`
   - **Deploy command**: `npx opennextjs-cloudflare deploy`
   - Root directory·나머지는 그대로
4. **Deploy**. 몇 분 걸린다. 실패하면 빌드 기록(Build log) 끝부분을 사용자에게 보여 달라고 해서 9단계 표로 원인을 찾는다.
5. 끝나면 Worker 화면에 사이트 주소(`https://<이름>.<계정>.workers.dev`)가 보인다.

### 비밀값 넣기

Worker 화면 **Settings → Variables and Secrets → Add**. 종류(Type)를 반드시 **Secret**으로 고르고, 아래 여섯 개를 하나씩 넣는다.
**사용자가 대시보드에 직접 입력한다.** 채팅으로 받지 않는다.

| 이름 | 값 |
|---|---|
| `NOTION_TOKEN` | 2-2단계의 `ntn_...` |
| `SUPABASE_SERVICE_ROLE_KEY` | 3단계의 secret(또는 service_role) 키 |
| `ADMIN_PASSWORD` | 관리자(나) 비밀번호 |
| `VIEWER_PASSWORD` | 공개 범위가 `비밀번호`인 글을 볼 손님용 비밀번호(관리자 비밀번호와 **다르게**) |
| `SESSION_SECRET` | 32자 이상 무작위 글자 |
| `CRON_SECRET` | 32자 이상 무작위 글자(`SESSION_SECRET`과 다르게) |

무작위 글자 만들기: 비밀번호 관리자(예: 브라우저·휴대폰의 비밀번호 생성기)로 40자짜리를 두 개 만들게 한다.
**AI가 대신 만들어 채팅에 보여 주지 않는다**(채팅 기록에 남으니까).

## 7. 사이트 주소 적기 (선택)

`SITE_URL`은 카카오톡·디스코드에 링크를 보낼 때 미리보기 그림 주소를 만드는 데만 쓴다. 6단계에서 나온 주소를
5단계처럼 `wrangler.jsonc`의 `"SITE_URL"`에 적고 Commit → 클라우드플레어가 알아서 다시 배포한다(몇 분).

## 8. 확인

1. `https://<주소>/admin` → `ADMIN_PASSWORD`로 로그인.
2. **지금 동기화** 누르기. 글이 많으면 "나눠서 동기화하는 중 · 남은 글 N개"가 보이며 여러 번 이어서 돈다(무료 플랜 한도 때문 — 정상).
   끝나면 추가·수정 숫자가 보인다. 노션에서 `상태`를 `작성 완료`로 바꾼 글만 온다.
3. 사이트 주소(`/`)를 열어 페어·글이 보이는지, 사진이 보이는지 확인.
4. 이후에는 6시간마다(한국 시각 03·09·15·21시) 자동으로 동기화된다. 꾸미기는 로그인한 상태에서 화면의 편집 버튼으로 한다.

## 9. 문제 해결

| 증상 | 원인과 해결 |
|---|---|
| 동기화 오류 "노션 DB 주소 환경변수 …가 비어 있어요" | `wrangler.jsonc`의 `vars`에 DB ID를 채우고 Commit(자동 재배포) |
| 동기화 오류에 `object_not_found` / `Could not find` | 노션 통합이 부모 페이지에 연결 안 됨(2-2의 4번) |
| 글이 안 와요 | 글 DB `상태`가 **선택(Select)** 종류이고 값이 정확히 `작성 완료`인지. 속성 이름 띄어쓰기 |
| 사진이 안 보여요 | `wrangler.jsonc`의 `SUPABASE_URL`이 비었거나 틀림(빌드 때 읽는다). 고치고 Commit |
| "Supabase 환경변수 … 설정되지 않았어요" | Worker → Settings → Variables and Secrets에 `SUPABASE_SERVICE_ROLE_KEY`가 Secret으로 있는지 |
| 배포 실패: `REPLACE_WITH_D1_DATABASE_ID` / D1 관련 오류 | 5단계 ②의 Database ID를 안 바꿨거나 틀림 |
| 배포 실패: 이름이 다르다는 오류(name mismatch) | 6단계 Project name과 `wrangler.jsonc`의 `"name"`이 똑같은지 |
| 배포 실패: R2 bucket 관련 오류 | 4단계 2번 버킷 이름이 정확히 `pair-archive-data`인지, R2를 켰는지 |
| 로그인 안 됨 / `SESSION_SECRET` 오류 | `SESSION_SECRET`이 32자 이상인지 |
| "남은 글 N개가 더 줄지 않아요" | 사진·북마크가 아주 많은 글 하나가 무료 한도(요청당 바깥 호출 50번) 안에 안 끝나는 것. 몇 번 더 누르면 이어서 옮긴다. 계속 같으면 그 글을 나눠 쓰거나, 클라우드플레어 **Workers 유료 플랜**(월 $5)으로 바꾸고 `wrangler.jsonc`의 `SYNC_SUBREQUEST_LIMIT`를 `"1000"`으로 |
| 페이지가 가끔 `Error 1102` | 무료 플랜의 계산 시간 한도(요청당 10ms)를 넘은 것. 새로고침하면 대개 된다. 자주 나면 Workers 유료 플랜 |
| 노션을 고쳤는데 사이트가 그대로 | 다음 자동 동기화(6시간마다)를 기다리거나 `/admin`에서 지금 동기화 |
| 오류 내용을 더 보고 싶다 | Worker 화면 **Logs**(관찰) 탭에서 서버 기록을 본다 |

Supabase 무료 프로젝트는 7일 동안 안 쓰면 일시정지되는데, 이 사이트는 매일 백업 때 Supabase를 읽어서 보통은 멈추지 않는다.

## 10. 나중에 바꿀 때

- **비밀번호 바꾸기**: Worker → Settings → Variables and Secrets에서 해당 Secret을 고친다.
- **설정값(노션 DB 등) 바꾸기**: 내 저장소의 `wrangler.jsonc`를 고치고 Commit → 자동으로 다시 배포된다.
- **노션 속성 이름을 다르게 쓰고 싶다**: 내 저장소의 `src/config/notion.ts`에서 이름만 바꾼다.
- **꾸미고 싶다**: `CUSTOMIZE-FOR-AI.md`(사이트 안 편집 기능 → 커스텀 CSS → 코드 순서로 안내).
- **새 기능을 만들고 싶다**: `ADD-FEATURE-FOR-AI.md`.
- **코드를 고치는 AI**는 `CLAUDE.md`와 `docs/ARCHITECTURE.md`를 먼저 읽는다.
- **(개발자용) 내 컴퓨터에서 하기**: Node.js 20+에서 `npm install`, 비밀값을 `.dev.vars`(형식 `이름=값`)에 두고
  `npm run preview`(로컬 실행) / `npx wrangler login` 뒤 `npm run deploy`(직접 배포).
