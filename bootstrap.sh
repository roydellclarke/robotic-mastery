#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
npm ci --prefix apps/web
if command -v uv >/dev/null 2>&1; then
  uv venv --python 3.11 --allow-existing .venv
  uv pip sync --python .venv/bin/python apps/api/requirements.lock
  .venv/bin/python -m alembic -c apps/api/alembic.ini upgrade head
else
  echo 'Web installed. Optional Python API requires uv and Python 3.11; see README.md.'
fi
printf '\nStart the academy: npm run dev\nOpen http://127.0.0.1:3100\n'
