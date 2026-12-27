#!/usr/bin/env bash
set -euo pipefail

if git diff --quiet origin/main HEAD; then
  echo "main과 다른 내용이 없어 PR을 열지 않는다."
  exit 0
fi

title="chore: staging에서 확인한 변경을 운영에 배포"
changes=$(git log --first-parent --format=%s origin/main..HEAD |
  { grep -oE '^Merge pull request #[0-9]+|\(#[0-9]+\)$' || true; } |
  { grep -oE '#[0-9]+' || true; } |
  sed 's/^/- /')
body="### 1. PR 요구사항

staging 배포와 자동 확인을 통과한 변경을 운영에 배포합니다.
직접 해보기: $STAGING_URL

### 2. 포함된 PR

${changes:-- 없음}

### 3. 그 외 리뷰어 요청사항

- merge commit으로 합쳐 주세요. 합치면 바로 운영에 배포됩니다."

number=$(gh pr list --base main --head staging --state open --json number --jq '.[0].number // empty')

if [[ -n "$number" ]]; then
  gh pr edit "$number" --body "$body"
else
  gh pr create --base main --head staging --title "$title" --body "$body"
fi
