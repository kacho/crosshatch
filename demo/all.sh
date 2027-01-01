#!/bin/sh
# Everything: both modes, all pages, popups and forms, with contact sheets
cd "$(dirname "$0")/.." || exit 1; for s in l d; do ./demo/full.sh $s; ./demo/forms.sh $s; ./demo/sheets.sh $s; done; ./demo/shot.sh demo/jobs-size.json >/dev/null; echo finished
