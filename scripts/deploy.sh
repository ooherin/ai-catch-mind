#!/usr/bin/env bash
set -euo pipefail

version=$1
root=$(cd "$(dirname "$0")/.." && pwd)
source_dir=$(mktemp -d)/app

git -C "$root" worktree add --detach "$source_dir" "$version"
mkdir -p "$source_dir/apps/web/public"
echo "$version" > "$source_dir/apps/web/public/version.txt"

(cd "$source_dir" && railway up --ci --service app)

node "$root/scripts/verify-deploy.js" "$APP_URL" "$version"
