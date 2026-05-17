#!/usr/bin/env bash
# Deploy Manasik to s3://fareez.dev/manasik/
# Requires: AWS CLI configured (aws configure)
#
# Usage:
#   ./deploy-s3.sh
#   ./deploy-s3.sh --invalidate E1234567890ABC   # optional CloudFront distribution ID

set -euo pipefail

BUCKET="fareez.dev"
PREFIX="manasik"
DEST="s3://${BUCKET}/${PREFIX}/"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$SCRIPT_DIR"

echo "→ Syncing to ${DEST}"

aws s3 sync . "$DEST" \
  --delete \
  --exclude ".git/*" \
  --exclude ".DS_Store" \
  --exclude "README.md" \
  --exclude "deploy-s3.sh" \
  --exclude "_redirects" \
  --cache-control "public, max-age=86400"

# App shell + service worker: avoid long CDN/browser cache so updates ship quickly
for file in index.html sw.js manifest.webmanifest; do
  if [[ -f "$file" ]]; then
    extra=()
    case "$file" in
      sw.js) extra=(--content-type "application/javascript") ;;
      manifest.webmanifest) extra=(--content-type "application/manifest+json") ;;
      index.html) extra=(--content-type "text/html; charset=utf-8") ;;
    esac
    aws s3 cp "$file" "${DEST}${file}" \
      --cache-control "public, max-age=0, must-revalidate" \
      "${extra[@]}"
    echo "  ✓ ${file} (no-cache)"
  fi
done

# Icons: cache longer when present
for file in icon-192.png icon-512.png icon-maskable.png; do
  if [[ -f "$file" ]]; then
    aws s3 cp "$file" "${DEST}${file}" \
      --content-type "image/png" \
      --cache-control "public, max-age=31536000, immutable"
    echo "  ✓ ${file}"
  fi
done

echo ""
echo "Done. Live at: https://fareez.dev/manasik/"
echo "Link from homepage: <a href=\"/manasik/\">Manasik</a>"

if [[ "${1:-}" == "--invalidate" && -n "${2:-}" ]]; then
  DIST_ID="$2"
  echo "→ CloudFront invalidation /${PREFIX}/* …"
  aws cloudfront create-invalidation \
    --distribution-id "$DIST_ID" \
    --paths "/${PREFIX}/*" \
    --output text --query 'Invalidation.Id'
fi
