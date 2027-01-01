#!/bin/sh
# Starts the demo home on http://127.0.0.1:8124 (only this Mac can open it)
cd "$(dirname "$0")"
docker network create crosshatch-demo >/dev/null 2>&1
docker run -d --name crosshatch-ha --network crosshatch-demo --memory 1800m --cpus 3 \
  -p 127.0.0.1:8124:8123 -v "$PWD/config:/config" -v "$PWD/../custom_components:/config/custom_components:ro" ghcr.io/home-assistant/home-assistant:2026.12.4
