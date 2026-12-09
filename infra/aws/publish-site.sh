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
  --exclude "*.mjs" --exclude "*.wasm" --cache-control "$long"
aws s3 sync assets/vendor "s3://$BUCKET/assets/vendor" \
  --exclude "*" --include "*.mjs" \
  --content-type "text/javascript; charset=utf-8" --cache-control "$long"
# WebAssembly needs its own type so browsers can compile it while it downloads (PGlite for the SQL pages).
aws s3 sync assets/vendor "s3://$BUCKET/assets/vendor" \
  --exclude "*" --include "*.wasm" \
  --content-type "application/wasm" --cache-control "$long"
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
