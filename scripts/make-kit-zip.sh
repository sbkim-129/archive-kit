#!/usr/bin/env bash
# 친구들에게 줄 zip과 시작하기 페이지 파일을 만든다(이 저장소 주인만 쓴다).
# git에 커밋된 파일만 담는다 — 내 컴퓨터에만 있는 .env·.dev.vars·secrets.json은 절대 들어가지 않는다.
# 시작하기 페이지(start-page/)와 이 스크립트(scripts/)는 zip에서 뺀다.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain -- . ':!start-page')" ]; then
  echo "커밋하지 않은 변경이 있어요. zip에는 커밋된 것만 들어가니 먼저 커밋해 주세요." >&2
  exit 1
fi

OUT=start-page/public
git archive --format=zip --prefix=pair-archive-kit/ -o "$OUT/pair-archive-kit.zip" HEAD -- . ':!start-page' ':!scripts'
cp SETUP-FOR-AI.md "$OUT/SETUP-FOR-AI.md"
echo "만들었어요: $OUT/pair-archive-kit.zip ($(git rev-parse --short HEAD))"
