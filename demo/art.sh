#!/bin/sh
# Showcase images: fresh screenshots, then composed into images/
cd "$(dirname "$0")/.."; [ "$1" = only ] || { ./demo/shot.sh demo/jobs-art.json >/dev/null & ./demo/shot.sh demo/jobs-zoom.json >/dev/null & wait; }
docker run --rm -v "$PWD:/w" -w /w --entrypoint python3 ghcr.io/home-assistant/home-assistant:2026.12.4 -c "
from PIL import Image
[Image.open(f).crop((0,0,Image.open(f).width,h)).convert('RGB').save(f) for f,h in (('demo/shots/a-tab1.png',1080),('demo/shots/a-palma.png',864))]"
docker run --rm --memory 900m --shm-size 300m -v "$PWD:/w" -w /w mcr.microsoft.com/playwright/python:v1.57.0-noble sh -c "python3 -c 'import playwright' 2>/dev/null || pip install -q --break-system-packages playwright==1.57.0 2>/dev/null; python3 -c \"
from playwright.sync_api import sync_playwright as P
with P() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1200,'height':750},device_scale_factor=2); g.goto('file:///w/demo/art/index.html'); g.wait_for_timeout(600)
    for s in g.query_selector_all('section'): s.screenshot(path='images/'+s.get_attribute('id')+'.png')
\""
ls -la images | awk '{print $5,$9}'
