#!/bin/sh
# Install test: a brand new Home Assistant, only the package copied in, as the README says
cd "$(dirname "$0")"; docker rm -f crosshatch-clean >/dev/null 2>&1; rm -rf clean; mkdir -p clean/custom_components
cp -R ../custom_components/crosshatch clean/custom_components/
docker run -d --name crosshatch-clean --network crosshatch-demo --memory 900m -p 127.0.0.1:8125:8123 -v "$PWD/clean:/config" ghcr.io/home-assistant/home-assistant:2026.12.4 >/dev/null
for i in $(seq 1 90); do curl -s -m 2 http://127.0.0.1:8125/api/onboarding | grep -q step && break; sleep .5; done
