#!/bin/sh
# Last check before a release: install test, all screens, all engines
cd "$(dirname "$0")/.."
./demo/clean.sh; cp demo/clean_test.py demo/clean/; docker exec crosshatch-clean python3 /config/clean_test.py; docker rm -f crosshatch-clean >/dev/null
./demo/shot.sh demo/jobs-zoom.json >/dev/null; ./demo/art.sh only >/dev/null
./demo/all.sh; ./demo/shot.sh demo/jobs-eng.json
docker run --rm -v "$PWD/demo:/d" -w /d/shots --entrypoint sh ghcr.io/home-assistant/home-assistant:2026.12.4 -c 'python3 ../audit.py webkit-home.png webkit-cards.png webkit-map.png firefox-home.png firefox-cards.png firefox-map.png'
docker logs crosshatch-ha 2>&1 | grep -iE "crosshatch" | grep -iE "error|exception" | head -5; echo DONE
