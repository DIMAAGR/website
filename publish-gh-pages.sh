#!/usr/bin/env bash
# Initial GitHub Pages deployment. Never modifies main or force-pushes.
set -euo pipefail
repo=DIMAAGR/Aether
base="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$base"
command -v gh >/dev/null
gh auth status
node --check dist/app.js
node check.mjs
# Resolve the branch through the GitHub API, distinguishing 404 from auth/network errors.
if gh api "repos/$repo/git/ref/heads/gh-pages" > /dev/null 2>&1; then
  echo "gh-pages already exists; refusing to overwrite it. Inspect the branch first." >&2; exit 1
fi
gh api "repos/$repo" --jq .full_name
tmp="$(mktemp -d "${TMPDIR:-/tmp}/aether-pages.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT
cp -R "$base/dist/." "$tmp/"
cd "$tmp"
git init -b gh-pages
git add .
git commit -m "Publish Aether engineering portal"
git remote add origin "https://github.com/$repo.git"
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin gh-pages
# If GitHub Pages already has a setup, do not silently replace it.
if gh api "repos/$repo/pages" --jq .html_url 2>/dev/null; then
  echo "Pages is already configured. Check Settings > Pages and select gh-pages / (root) if needed."
else
  gh api --method POST "repos/$repo/pages" -f 'source[branch]=gh-pages' -f 'source[path]=/' --jq .html_url
fi
echo "Check deployment: gh api repos/$repo/pages"
