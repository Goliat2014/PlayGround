#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT

run_timed() {
  local label="$1"
  shift
  /usr/bin/time -f "[timing] ${label}: %e s" "$@"
}

if [[ -f package-lock.json ]]; then
  run_timed "npm ci" npm ci
else
  run_timed "npm install" npm install
fi
run_timed "npm run build" npm run build

DEPLOYMENT_DIR="/home/runner/work/_temp/omgithub-web"
run_timed "create deployment metadata directory" mkdir -p "$DEPLOYMENT_DIR"
PROJECT_DIR="$PROJECT_DIR" DEPLOYMENT_DIR="$DEPLOYMENT_DIR" run_timed "write deployment metadata" node --input-type=module -e 'import { writeFileSync } from "node:fs"; const project = process.env.PROJECT_DIR; const output = `${project}/dist`; writeFileSync(`${process.env.DEPLOYMENT_DIR}/deployment-output.json`, JSON.stringify({ project, directory: output }));'

printf 'Serving %s on port %s\n' "$PROJECT_DIR/dist" "$PORT"
exec /usr/bin/time -f '[timing] vite preview: %e s' npm run preview -- --host 0.0.0.0 --port "$PORT" --strictPort
