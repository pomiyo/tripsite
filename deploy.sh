#!/usr/bin/env bash
set -euo pipefail

# Manual dual-deployment script for GitHub Pages and Codeberg Pages.
#
# Usage:
#   1) Using existing git remotes named "origin" (GitHub) and "codeberg" (Codeberg):
#        ./deploy.sh
#
#   2) Or passing explicit remote URLs / credentials via environment variables:
#        GITHUB_REMOTE="https://github.com/<user>/<repo>.git" \
#        CODEBERG_REMOTE="https://<user>:<token>@codeberg.org/<user>/<repo>.git" \
#        ./deploy.sh
#
#   3) Or setting CODEBERG_USER, CODEBERG_REPO, and CODEBERG_TOKEN:
#        CODEBERG_USER="<user>" CODEBERG_REPO="<repo>" CODEBERG_TOKEN="<token>" ./deploy.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "==> Building portable static site (dist/)..."
npm run build
touch dist/.nojekyll

GITHUB_URL="${GITHUB_REMOTE:-$(git remote get-url origin 2>/dev/null || true)}"
CODEBERG_URL="${CODEBERG_REMOTE:-$(git remote get-url codeberg 2>/dev/null || true)}"

if [ -z "$CODEBERG_URL" ] && [ -n "${CODEBERG_USER:-}" ] && [ -n "${CODEBERG_REPO:-}" ]; then
  if [ -n "${CODEBERG_TOKEN:-}" ]; then
    CODEBERG_URL="https://${CODEBERG_USER}:${CODEBERG_TOKEN}@codeberg.org/${CODEBERG_USER}/${CODEBERG_REPO}.git"
  else
    CODEBERG_URL="https://codeberg.org/${CODEBERG_USER}/${CODEBERG_REPO}.git"
  fi
fi

if [ -z "$GITHUB_URL" ] && [ -z "$CODEBERG_URL" ]; then
  echo "Error: No GitHub or Codeberg remote found."
  echo "Add remotes ('origin' / 'codeberg') or pass GITHUB_REMOTE / CODEBERG_REMOTE."
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

cp -R dist/. "$TMP_DIR/"
touch "$TMP_DIR/.nojekyll"

push_to_target() {
  local label="$1"
  local remote_url="$2"
  local target_branch="$3"

  echo "==> Deploying dist/ to ${label} (${target_branch} branch)..."
  (
    cd "$TMP_DIR"
    rm -rf .git
    git init -b "$target_branch" >/dev/null
    git add -A
    git commit -m "Manual deploy $(date -u +'%Y-%m-%d %H:%M:%S UTC')" >/dev/null
    git push --force "$remote_url" "${target_branch}:${target_branch}"
  )
  echo "    Done: ${label}"
}

if [ -n "$GITHUB_URL" ]; then
  # Pushes static output to gh-pages branch (or use main + GitHub Actions).
  push_to_target "GitHub Pages" "$GITHUB_URL" "${GITHUB_PAGES_BRANCH:-gh-pages}"
fi

if [ -n "$CODEBERG_URL" ]; then
  push_to_target "Codeberg Pages" "$CODEBERG_URL" "pages"
fi

echo "==> Dual deployment complete!"
