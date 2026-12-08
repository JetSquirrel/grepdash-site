#!/bin/sh
# Build the whole site into dist/grepdash-site: the product page from home/
# at the root, the VitePress docs under docs/. GitHub Pages serves the folder
# at https://jetsquirrel.github.io/grepdash-site/; node scripts/serve.mjs
# serves dist/ locally under the same paths.
set -eu
cd "$(dirname "$0")/.."

out=dist/grepdash-site
rm -rf dist
npm --prefix docs ci --silent
npm --prefix docs run build          # writes $out/docs (see outDir)
cp -R home/. "$out/"
touch "$out/.nojekyll"               # serve .md and dotfiles as they are

# The download buttons name the latest GrepDash release. Ask GitHub which
# one that is; offline, or before the first release, use RELEASE.
version=$(curl -fsSL -m 10 ${GITHUB_TOKEN:+-H "Authorization: Bearer $GITHUB_TOKEN"} \
  https://api.github.com/repos/JetSquirrel/GrepDash/releases/latest 2>/dev/null \
  | sed -n 's/.*"tag_name": *"v\{0,1\}\([^"]*\)".*/\1/p' | head -n 1) || true
[ -n "$version" ] || version=$(tr -d ' \n' < RELEASE)
find "$out" -maxdepth 2 \( -name '*.html' -o -name '*.md' -o -name '*.js' \) ! -path "$out/docs/*" -print \
  | while IFS= read -r f; do sed -i.bak "s/{{VERSION}}/$version/g" "$f" && rm "$f.bak"; done
echo "GrepDash version on the download buttons: $version"

node scripts/check.mjs "$out"
echo "Built $out: $(find "$out" -type f | wc -l | tr -d ' ') files"
