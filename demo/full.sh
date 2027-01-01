#!/bin/sh
# full.sh l|d : photographs and measures every screen of one mode
cd "$(dirname "$0")/.."; s=$1
./demo/shot.sh demo/jobs-pages-$s.json > demo/shots/log1-$s & ./demo/shot.sh demo/jobs-more-$s.json > demo/shots/log2-$s & wait
grep -hvE "^[ld]-[a-z0-9.-]+ +(True|1)? *$" demo/shots/log1-$s demo/shots/log2-$s | cut -c1-200
docker run --rm -v "$PWD/demo:/d" -w /d/shots --entrypoint sh ghcr.io/home-assistant/home-assistant:2026.12.4 -c "ls $s-*.png | grep -vE 'phone|tablet|boox|dpr' | xargs -P4 -n12 python3 ../audit.py" | grep -v "0.000%"
