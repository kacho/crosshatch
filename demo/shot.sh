#!/bin/sh
# ./demo/shot.sh jobs.json - screenshots land in demo/shots
cd "$(dirname "$0")/.."; mkdir -p demo/shots
docker run --rm --network crosshatch-demo --memory 1100m --shm-size 300m -v "$PWD:/w" -w /w mcr.microsoft.com/playwright/python:v1.57.0-noble sh -c "python3 -c 'import playwright' 2>/dev/null || pip install -q --break-system-packages playwright==1.57.0 2>/dev/null; python3 demo/shot.py $1"
