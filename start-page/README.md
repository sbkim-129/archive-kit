# 시작하기 페이지 (밀키트를 나눠 주는 사람용)

친구들이 들어오는 안내 페이지. 설치하는 친구는 이 폴더를 무시해도 된다.

## 올리는 법 (클라우드플레어, 한 번만)

1. `wrangler.jsonc`의 `"name"`(지금 `archive-kit`)이 Worker 이름이자 주소가 된다(`https://<이름>.<계정>.workers.dev`). 대시보드의 Worker 이름과 같게 둔다.
2. 클라우드플레어 대시보드 **Workers & Pages → Create → Import a repository** → 이 저장소(`archive-kit`).
3. 설정:
   - Project name: 1의 이름과 똑같이
   - Root directory: `start-page`
   - Build command: `cp ../SETUP-FOR-AI.md public/SETUP-FOR-AI.md`
   - Deploy command: `npx wrangler deploy`
4. Deploy. 이후 저장소의 `SETUP-FOR-AI.md`를 고치면 페이지도 알아서 다시 올라간다.

검색엔진에는 안 나오게 해 두었다(`public/_headers`, `robots.txt`). 링크를 아는 사람만 들어온다.

## 들어 있는 페이지
- `index.html` — 시작하기(설치 방법, AI에게 보낼 문장)
- `guide.html` — 사용 가이드(설치한 사이트의 기능 쓰는 법, 사람용)
- `style.css` — 두 페이지가 같이 쓰는 모양
- `llms.txt` — AI용 안내 목록, `SETUP-FOR-AI.md` — 빌드 때 저장소 맨 위에서 복사해 온다

사이트 기능이 바뀌면 `guide.html`도 같이 고친다.
