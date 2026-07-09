#!/usr/bin/env bash
#
# Build the real site and deploy it to S3 + CloudFront.
#
#   1. npm run build:real            (bakes /data into dist/)
#   2. read bucket + distribution id from terraform outputs
#   3. aws s3 sync dist/ -> bucket   (two passes: long-cache assets, no-cache html)
#   4. invalidate the CloudFront cache
#
# Run from anywhere: paths are resolved relative to the repo root.
# Requires: terraform (with applied state in infra/), aws CLI (configured creds),
#           npm. Set AWS_PROFILE / AWS_REGION in your environment as needed.

set -euo pipefail

# Resolve repo root (this script lives in <root>/scripts/).
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
INFRA_DIR="$ROOT_DIR/infra"
DIST_DIR="$ROOT_DIR/dist"

log()  { printf '\033[1;36m==>\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31mError:\033[0m %s\n' "$*" >&2; exit 1; }

# --- Preflight: required tools ----------------------------------------------
command -v aws >/dev/null 2>&1       || fail "aws CLI not found. Install it and configure credentials (aws configure)."
command -v terraform >/dev/null 2>&1 || fail "terraform not found. Install it and run 'terraform apply' in infra/ first."
command -v npm >/dev/null 2>&1       || fail "npm not found. Install Node 20+ and npm."

# --- Read infrastructure outputs --------------------------------------------
log "Reading Terraform outputs from $INFRA_DIR"
BUCKET="$(terraform -chdir="$INFRA_DIR" output -raw bucket 2>/dev/null)" \
  || fail "Could not read 'bucket' output. Have you run 'terraform apply' in infra/?"
DIST_ID="$(terraform -chdir="$INFRA_DIR" output -raw distribution_id 2>/dev/null)" \
  || fail "Could not read 'distribution_id' output. Have you run 'terraform apply' in infra/?"

[ -n "$BUCKET" ]  || fail "'bucket' output is empty."
[ -n "$DIST_ID" ] || fail "'distribution_id' output is empty."

log "Target bucket:       $BUCKET"
log "Target distribution: $DIST_ID"

# --- Build ------------------------------------------------------------------
log "Building the real site (npm run build:real)"
( cd "$ROOT_DIR" && npm run build:real )

[ -d "$DIST_DIR" ] || fail "Build did not produce a dist/ directory."
[ -f "$DIST_DIR/index.html" ] || fail "dist/index.html missing after build."

# --- Sync -------------------------------------------------------------------
# Pass 1: everything EXCEPT html, with a long immutable cache. Vite fingerprints
# asset filenames, so they can be cached for a year. --delete prunes stale keys.
log "Syncing hashed assets (long cache-control)"
aws s3 sync "$DIST_DIR/" "s3://$BUCKET/" \
  --delete \
  --exclude "*.html" \
  --cache-control "public, max-age=31536000, immutable"

# Pass 2: html (chiefly index.html) with no-cache so new deploys show instantly.
# CloudFront also has a no-cache behavior for /index.html; this sets the origin
# header to match.
log "Syncing HTML (no-cache)"
aws s3 sync "$DIST_DIR/" "s3://$BUCKET/" \
  --delete \
  --exclude "*" \
  --include "*.html" \
  --cache-control "public, max-age=0, must-revalidate"

# --- Invalidate -------------------------------------------------------------
log "Creating CloudFront invalidation (/*)"
aws cloudfront create-invalidation \
  --distribution-id "$DIST_ID" \
  --paths '/*' \
  --output table

log "Deploy complete."
