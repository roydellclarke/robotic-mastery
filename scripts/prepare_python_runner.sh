#!/usr/bin/env bash
# Prepare the isolated Python runner used by apps/api/code_runner.py.
#
# This is the ONLY step that pulls an image. The API itself always runs with
# --pull=never and fails closed when the image is missing.
#
#   scripts/prepare_python_runner.sh            # pull/verify the default image
#   ACADEMY_RUNNER_IMAGE=... scripts/prepare_python_runner.sh
#
# After it succeeds, start the API with ACADEMY_CODE_RUNNER=1 to enable checks.
set -euo pipefail

IMAGE="${ACADEMY_RUNNER_IMAGE:-python:3.11.14-slim-bookworm}"
LABEL="org.robotics-academy.runner=1"

if ! command -v docker >/dev/null 2>&1; then
  echo "error: docker CLI not found on PATH" >&2
  exit 1
fi

if ! docker version --format '{{.Server.Version}}' >/dev/null; then
  echo "error: Docker engine is not reachable" >&2
  exit 1
fi

if docker image inspect --format '{{.Id}}' "$IMAGE" >/dev/null 2>&1; then
  echo "image present: $IMAGE"
else
  echo "pulling $IMAGE"
  docker pull "$IMAGE"
fi

echo "image id: $(docker image inspect --format '{{.Id}}' "$IMAGE")"

# Remove runner containers left behind by a crashed API process. Only containers
# that have already stopped (exited/dead) are touched; a running or just-created
# container may be a live check, so it is never removed here. Repeated status
# filters are OR'd by Docker; the label filter is AND'd with them. No --force:
# if a container restarted in the meantime, rm refuses instead of killing it.
stale="$(docker ps --all --quiet --filter "label=$LABEL" \
  --filter status=exited --filter status=dead)"
if [ -n "$stale" ]; then
  echo "removing stopped runner containers: $(echo $stale | tr '\n' ' ')"
  # shellcheck disable=SC2086
  if ! docker rm --volumes $stale >/dev/null; then
    echo "warning: some stopped runner containers could not be removed" >&2
  fi
fi

# Smoke test with the same isolation flags the API uses.
docker run --rm --pull=never --network=none --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=4m,mode=1777 \
  --user 10001:10001 --cap-drop=ALL --security-opt=no-new-privileges \
  --memory=128m --memory-swap=128m --cpus=1 --pids-limit=32 \
  --entrypoint python3 "$IMAGE" -I -B -c \
  'import os, sys; assert os.getuid() == 10001; print("runner ok: Python", sys.version.split()[0])'

echo "ready: export ACADEMY_CODE_RUNNER=1 (and ACADEMY_RUNNER_IMAGE=$IMAGE if not the default)"
