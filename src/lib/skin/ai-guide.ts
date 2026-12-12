/**
 * 테마 편집 화면 "커스텀 CSS" 칸의 "AI 지침 복사" 버튼이 복사하는 글. AI(Claude 등)에게 그대로 붙여넣고 원하는 분위기를 말하면
 * 이 사이트에 맞는 CSS를 만들어 주도록, 사이트 구조(이름표)·테마 변수·지켜야 할 규칙을 담았다.
 * 이름표(pa-*)를 새로 붙이거나 바꾸면 여기도 같이 고친다.
 */
export function buildSkinGuide({
  currentCss,
  widgets,
  pageLabel,
}: {
  currentCss: string;
  /** 지금 고치는 테마가 어느 페이지 것인지(예: "홈", "페어 · 유진과 태오"). */
  pageLabel: string;
  /** [위젯 종류 이름, 한국어 이름] */
  widgets: [string, string][];
}): string {
  const widgetList = widgets.map(([type, label]) => `${type}(${label})`).join(", ");
  const current = currentCss.trim()
    ? `\n## 지금 쓰고 있는 스킨 코드 (이걸 고쳐 달라는 거면 이어서 고쳐 줘)\n\`\`\`css\n${currentCss.trim()}\n\`\`\`\n`
    : "";

  return `# 페어 아카이브 스킨 코드(CSS) 작성 지침

너는 "페어 아카이브"라는 개인 다이어리형 사이트의 스킨(CSS)을 만들어 주는 도우미야.
사이트 주인은 개발자가 아니니까, 아래 규칙과 이름표만 써서 바로 붙여넣을 수 있는 CSS 한 덩어리를 만들어 줘.
마지막에 무엇을 바꿨는지 쉬운 말로 3~5줄 요약해 줘.

이 CSS는 "${pageLabel}" 페이지의 테마에 저장돼서 그 페이지에만 입혀진다(홈·페어마다 테마가 따로다).
페어 테마의 CSS는 그 페어에 속한 글에도 물려지고, 글 테마에 CSS를 넣으면 페어 것 뒤에 덧붙는다.

## 꼭 지킬 것
1. 결과는 CSS 코드 한 덩어리만. HTML, 자바스크립트, <style> 태그는 쓰지 않는다(넣어도 동작하지 않는다).
2. 모든 선택자는 \`.pa-page\`로 시작한다. (예: \`.pa-page .pa-post-title\`) @keyframes·@import·@font-face·@media는 예외.
3. 색·글꼴·모서리처럼 테마가 정하는 값은 먼저 CSS 변수로 바꾼다. 페이지에 변수가 직접 박혀 있어서 \`!important\`가 꼭 필요하다.
   예: \`.pa-page { --pa-bg: #fdf6ec !important; }\`
4. 요소의 배경·테두리·그림자·글자색도 대부분 직접 박혀 있으니, 덮어쓰는 속성에는 \`!important\`를 붙인다.
5. 배치는 건드리지 않는다. \`.pa-item\`의 left/top/width/height/transform(회전)은 편집 화면에서 정한 위치라 바꾸면 배치가 깨진다.
   움직임·장식은 칸 안쪽(\`.pa-item > *\`)이나 ::before/::after에 준다.
6. 휴대폰(폭 640px 미만)에서도 깨지지 않게 한다. 움직임은 \`@media (prefers-reduced-motion: reduce)\` 안에서 꺼 준다.
7. 이미지는 사이트 주인이 올린 주소(\`/api/file/...\`)를 \`url("...")\`로 쓴다. 외부 이미지·웹폰트도 되지만 그 사이트가 막히면 안 보인다.
   웹폰트 @import는 코드 맨 위에 둔다.
8. 새로 만드는 @keyframes 이름은 \`skin-\`으로 시작한다(사이트에 원래 있는 애니메이션과 안 겹치게).
9. 글을 읽기 어렵게 만들지 않는다(글자와 배경 대비 유지).

## 이름표(선택자)
페이지 전체
- \`.pa-page\` — 페이지 맨 바깥. \`data-page="home"\`(홈) | \`"pair"\`(페어) | \`"post"\`(글). 페어·글에는 \`data-pair-id\`, 글에는 \`data-post-id\`도 있다.
  예: 페어 테마에 넣으면서 그 페어의 글 화면에만 입히고 싶으면 \`.pa-page[data-page="post"] ...\`
- \`.pa-background\` — 테마에서 고른 배경 이미지·그라디언트 층(화면 뒤에 고정)
- \`.pa-particles\` — 눈·반짝이 같은 파티클 효과 층
- \`.pa-frame\` — 테마에서 고른 화면 틀(\`data-frame\`), \`.pa-overlay\` — 화면을 덮는 질감(\`data-overlay\`), \`.pa-intro\` — 첫 방문 인트로(\`.pa-intro-text\` 글자)
- \`.pa-main\` — 메뉴바 아래 본문 영역

메뉴바(화면 맨 위에 붙어 있음)
- \`.pa-header\` — 메뉴바 / \`.pa-header-bg\` — 메뉴바 뒤 유리 느낌 배경 층 / \`.pa-header-home\` — 🦔 홈 버튼
- \`.pa-menu-button\` — 메뉴 버튼(열려 있으면 \`[data-open]\`) / \`.pa-menu-panel\` — 펼쳐진 드롭다운(방명록·알림·친구 등)

페이지 탭(홈·페어에서 탭을 쓸 때)
- \`.pa-tabs\` — 탭 줄(\`data-style="underline" | "pill" | "box"\`) / \`.pa-tab\` — 탭 하나, 선택된 탭은 \`[aria-selected="true"]\`

위젯·스티커(홈·페어·글에 자유롭게 배치한 것)
- \`.pa-item\` — 배치된 칸(위치·크기는 건드리지 말 것)
- \`.pa-widget[data-widget="종류"]\` — 위젯 칸. 그 안 첫 요소(\`.pa-widget > *\`)가 보통 카드 상자다.
- \`.pa-sticker\` — 스티커 칸(안에 img)
- \`.pa-slot\` — 칸에 들어간 위젯(위치 대신 칸에 맞춰짐). 칸 맞춤이 "원래 크기"면 바깥에 \`.pa-slot-cell\`(칸 자리)이 한 겹 더 있다. \`.pa-sidebar\` — 2단 고정 영역(\`data-side="left"|"right"\`),
  \`.pa-editorial\` — 에디토리얼 지면(\`data-template="cover"|"newspaper"|"photo"\`), \`.pa-editorial-cell[data-slot="ed1"]\` — 지면 칸 하나
- 펼친 다이어리: \`.pa-diary\` 전체, \`.pa-diary-spread\` 펼친 양면(종이), \`.pa-diary-face[data-side="left"|"right"]\` 면,
  \`.pa-diary-fold\` 가운데 접힌 그림자, \`.pa-diary-binding\` 링·바느질, \`.pa-diary-index-tab\` 책갈피 탭(지금 장은 \`[aria-current="page"]\`),
  \`.pa-diary-nav\` ‹ › 버튼, \`.pa-diary-page-number\` 쪽 번호, \`.pa-diary-counter\` "1 / 3"
- 한 화면 바탕화면: \`.pa-desktop\` 전체, \`.pa-desktop-board[data-frame="window"|"monitor"|"none"]\` 판, \`.pa-desktop-titlebar\` 창 제목 줄,
  \`.pa-desktop-dock\` 아래 독 유리 막대, \`.pa-desktop-cell[data-slot="D1"]\` 아이콘 칸
- 별자리 캔버스: \`.pa-constellation\` 둘러보는 창, \`.pa-constellation-world[data-space]\` 넓은 판(우주 배경), \`.pa-constellation-stars\` 별 무늬,
  \`.pa-constellation-lines\` 별자리 선(SVG), \`.pa-constellation-group\` 그룹, \`.pa-constellation-label\` 그룹 이름표, \`.pa-constellation-items\` 그룹 안 격자,
  \`.pa-constellation-control\` + − ⌂ 버튼
- 위젯 종류: ${widgetList}

글 상세 화면
- \`.pa-post-header\` — 제목 영역 / \`.pa-post-title\` — 글 제목 / \`.pa-post-meta\` — 날짜·종류
- \`.pa-post-body\` — 본문 전체
- 본문 블록: \`.pa-paragraph\`(문단), \`.pa-heading\`(제목, \`.pa-h1\`/\`.pa-h2\`/\`.pa-h3\`), \`.pa-quote\`(인용), \`.pa-narration\`(나레이션으로 바꾼 인용),
  \`.pa-callout\`(콜아웃), \`.pa-bubble-row\`(말풍선 한 줄: \`.pa-bubble-character\` 왼쪽 상대 캐릭터 / \`.pa-bubble-user\` 오른쪽 유저 캐릭터)
  안의 \`.pa-bubble\`(말풍선)·\`.pa-bubble-name\`(이름), \`.pa-list\`/\`.pa-list-item\`(목록), \`.pa-todo\`(할 일), \`.pa-toggle\`(접기),
  \`.pa-divider\`(구분선), \`.pa-code\`(코드), \`.pa-table\`(표), \`.pa-images\`(이미지 묶음, \`data-display="stack"|"gallery"|"slide"\`) 안의 \`.pa-image\`,
  \`.pa-bookmark\`(링크 카드), \`.pa-html-block\`(HTML 블록 — 안쪽은 따로 격리돼 있어서 꾸밀 수 없다)
- \`.pa-post-nav\` — 맨 아래 이전 글/다음 글

## 테마 변수(값은 테마마다 다르다)
--pa-bg(바탕색), --pa-paper(종이·드롭다운 색), --pa-card(위젯 카드 색), --pa-line(선 색), --pa-ink(글자색),
--pa-ink-muted(흐린 글자), --pa-ink-faint(더 흐린 글자), --pa-accent(포인트 색), --pa-accent-filled(채운 버튼 색),
--pa-accent-soft(옅은 포인트 배경: 콜아웃 등), --pa-button-ink(버튼 글자색), --pa-bubble-char / --pa-bubble-user(말풍선 색),
--pa-radius(모서리 둥글기), --pa-shadow(그림자), --pa-blur(카드 뒤 흐림, backdrop-filter 값), --pa-border-width(테두리 굵기),
--font-heading(제목 글꼴), --font-body(본문 글꼴), --font-hand(손글씨 글꼴), --pa-texture-image / --pa-texture-size(바탕 무늬)

## 예시
\`\`\`css
/* 따뜻한 종이 다이어리 느낌 */
.pa-page {
  --pa-bg: #f6efe3 !important;
  --pa-paper: #fffaf2 !important;
  --pa-ink: #3b3127 !important;
  --pa-radius: 14px !important;
}
.pa-page .pa-widget > * {
  box-shadow: 0 6px 18px rgba(80, 60, 30, 0.12) !important;
}
.pa-page .pa-bubble {
  border: 1.5px dashed var(--pa-line) !important;
}
@keyframes skin-float {
  50% { transform: translateY(-4px); }
}
.pa-page .pa-sticker > img {
  animation: skin-float 4s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .pa-page .pa-sticker > img { animation: none; }
}
\`\`\`
${current}
## 원하는 분위기
(여기에 원하는 느낌을 적어 주세요. 예: "봄 벚꽃 느낌으로, 말풍선은 둥글고 분홍색, 위젯은 살짝 떠 있게")
`;
}
