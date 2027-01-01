#!/bin/sh
cd "$(dirname "$0")/.."; s=$1; ./demo/shot.sh demo/jobs-forms-$s.json | grep -vE "^[ld]-f-[a-z]+ +1? *$"
docker run --rm -v "$PWD/demo:/d" -w /d/shots --entrypoint sh ghcr.io/home-assistant/home-assistant:2026.12.4 -c "ls $s-f-*.png | xargs -P3 -n6 python3 ../audit.py | grep -v 0.000%; for i in 1 2; do python3 ../sheet.py F-$s-\$i.png 3 \$(ls $s-f-*.png | awk \"NR>(\$i-1)*9 && NR<=\$i*9\") & done; wait"
