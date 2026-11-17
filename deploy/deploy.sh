#!/usr/bin/env bash
# Deploy the current branch on the VPS: pull, install, build, migrate, reload PM2.
# Run from anywhere as the deploy user:  ./deploy/deploy.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export CV_ENV_FILE="${CV_ENV_FILE:-/etc/code-vaidya/.env}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:4000/v1/health}"

log() { printf '\n==> %s\n' "$*"; }

if [[ ! -r "$CV_ENV_FILE" ]]; then
  echo "Env file $CV_ENV_FILE is missing or unreadable. See deploy/README-deploy.md step 4." >&2
  exit 1
fi

cd "$APP_DIR"

log "git pull ($(git rev-parse --abbrev-ref HEAD))"
git pull --ff-only

log "npm ci"
npm ci --no-audit --no-fund

log "npm run build"
npm run build

log "prisma migrate deploy"
npm run db:migrate:deploy

export GIT_COMMIT="$(git rev-parse --short HEAD)"
log "pm2 reload (commit $GIT_COMMIT)"
pm2 startOrReload deploy/ecosystem.config.cjs --update-env
pm2 save

log "health check"
for _ in $(seq 1 20); do
  if body="$(curl -fsS "$HEALTH_URL" 2>/dev/null)"; then
    echo "$body"
    echo
    echo "Deployed $GIT_COMMIT."
    exit 0
  fi
  sleep 1
done
echo "API did not report healthy at $HEALTH_URL within 20 s. Check: pm2 logs cv-api --lines 100" >&2
exit 1
