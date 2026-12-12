#!/usr/bin/env bash
# Upload a built site folder (python tools/precompress.py --out dist) to an S3 bucket behind CloudFront, with the same
# content types and cache rules as the production deploy (.github/workflows/deploy-aws.yml, "upload files").
# Used by the staging deploy (.github/workflows/deploy-staging.yml). tests/test_staging.py keeps the two in step.
#   infra/aws/publish-site.sh <dist folder> <bucket>
set -euo pipefail
cd "$1"; BUCKET=$2
skip=(--exclude "*.br" --exclude "*.gz")
# Assets: cached for a day. .mjs is set explicitly so browsers accept it as a module.
aws s3 sync assets "s3://$BUCKET/assets" --delete "${skip[@]}" --exclude "vendor/*" \
  --exclude "*.mjs" --exclude "*.wasm" --cache-control "public, max-age=86400"
# Vendor files sit in versioned folders (pglite-0.6.2/...): a new version is a new address, so a year, immutable.
long="public, max-age=31536000, immutable"
aws s3 sync assets/vendor "s3://$BUCKET/assets/vendor" --delete "${skip[@]}" \
  --exclude "*.mjs" --exclude "*.wasm" --exclude "*.woff2" --cache-control "$long"
# the typefaces (geist-5.3.1/, geist-mono-5.3.1/): their own type, already compressed
aws s3 sync assets/vendor "s3://$BUCKET/assets/vendor" \
  --exclude "*" --include "*.woff2" \
  --content-type "font/woff2" --cache-control "$long"
aws s3 sync assets/vendor "s3://$BUCKET/assets/vendor" \
  --exclude "*" --include "*.mjs" \
  --content-type "text/javascript; charset=utf-8" --cache-control "$long"
# WebAssembly needs its own type so browsers can compile it while it downloads (PGlite for the SQL pages).
aws s3 sync assets/vendor "s3://$BUCKET/assets/vendor" \
  --exclude "*" --include "*.wasm" \
  --content-type "application/wasm" --cache-control "$long"
# Track bundles (build.py, Phase 2): named by their content hash, so a year, immutable. Never --delete here:
# a tab still running the previous page keeps fetching the bundles it names (old ones are pruned below).
aws s3 sync b "s3://$BUCKET/b" --exclude "*" --include "*.js" \
  --content-type "text/javascript; charset=utf-8" --cache-control "$long"
# Premium lessons (build.py PREMIUM_DIR, LR-SEC-004): the same rules; CloudFront serves p/* only with the Full
# Access cookie once the hosting stack's PremiumKeyGroupId is set (until then like b/)
aws s3 sync p "s3://$BUCKET/p" --exclude "*" --include "*.js" \
  --content-type "text/javascript; charset=utf-8" --cache-control "$long"
# which bundles this deploy's page names, so the prune step keeps them
rec="deploys/$(date -u +%Y%m%dT%H%M%SZ)-${GITHUB_SHA:-local}.txt"
ls b/*.js p/*.js > deploy-record.txt
aws s3 cp deploy-record.txt "s3://$BUCKET/$rec" --content-type "text/plain" --cache-control "no-cache"
# Brotli and gzip copies, uploaded before the page so a new page never points at a missing copy.
for f in $(find . -name "*.br" -o -name "*.gz" | sed 's|^\./||'); do
  orig=${f%.*}; enc=$([ "${f##*.}" = br ] && echo br || echo gzip)
  case "$orig" in
    index.html) type="text/html; charset=utf-8"; cache="no-cache" ;;
    assets/vendor/*) type="application/octet-stream"; cache="$long" ;;
    *) type="application/octet-stream"; cache="public, max-age=86400" ;;
  esac
  aws s3 cp "$f" "s3://$BUCKET/$f" --content-type "$type" --content-encoding "$enc" --cache-control "$cache"
done
# The page itself: browsers always check for a newer copy.
aws s3 cp index.html "s3://$BUCKET/index.html" \
  --content-type "text/html; charset=utf-8" --cache-control "no-cache"
