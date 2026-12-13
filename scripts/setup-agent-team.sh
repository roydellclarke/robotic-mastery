#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v uv >/dev/null; then
  echo "Install uv first, then rerun this script." >&2
  exit 1
fi
if [[ ! -x .venv-ai/bin/python ]]; then
  uv venv --python 3.11 .venv-ai
fi
uv pip sync --python .venv-ai/bin/python apps/api/requirements-ai.lock
echo "Optional agent environment installed. No model call was made."
echo "Run: LITELLM_LOCAL_MODEL_COST_MAP=True .venv-ai/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8100"
