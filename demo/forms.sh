#!/bin/sh
cd "$(dirname "$0")/.." || exit 1; . ./demo/images.sh; s=$1; ./demo/shot.sh demo/jobs-forms-$s.json | grep -vE "^[ld]-f-[a-z]+ +1? *$"
docker run --rm -v "$PWD/demo:/d" -w /d/shots --entrypoint sh $HA -c "ls $s-f-*.png | xargs -P3 -n6 python3 ../audit.py | grep -v 0.000%; for i in 1 2; do python3 ../sheet.py F-$s-\$i.png 3 \$(ls $s-f-*.png | awk \"NR>(\$i-1)*9 && NR<=\$i*9\") & done; wait"
