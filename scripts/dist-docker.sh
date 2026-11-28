#!/usr/bin/env bash
# Builds the Windows installer from Linux/WSL inside the electron-builder image, which brings Wine.
set -euo pipefail
cd "$(dirname "$0")/.."

# Volumes keep the container's node_modules and downloads apart from the local ones.
docker run --rm \
  -v "$PWD:/project" \
  -v moyplayer-node-modules:/project/node_modules \
  -v moyplayer-cache:/root/.cache \
  -w /project \
  -e OWNER="$(id -u):$(id -g)" \
  electronuserland/builder:wine \
  bash -c 'trap "chown -R $OWNER dist out 2>/dev/null || true" EXIT; npm ci && npm run dist'
