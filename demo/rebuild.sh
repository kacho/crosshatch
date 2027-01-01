#!/bin/sh
# Restarts the demo home with the current package; "full" also rebuilds rooms, dashboard and history
cd "$(dirname "$0")" || exit 1; . ./images.sh; cp .login.json config/login.json; cp build_home.py history.py config/
docker stop -t 30 crosshatch-ha >/dev/null 2>&1   # properly, or a login made just now is lost
docker rm crosshatch-ha >/dev/null 2>&1
up() { for i in $(seq 1 60); do curl -s -m 2 -o /dev/null -w '%{http_code}' http://127.0.0.1:8124/manifest.json | grep -q 200 && break; sleep 1; done; for i in $(seq 1 40); do python3 ws.py states 2>/dev/null | grep -q ready && break; sleep .5; done; }
./start.sh >/dev/null; up
if [ "$1" = full ]; then
  docker exec crosshatch-ha python3 /config/build_home.py
  docker stop -t 30 crosshatch-ha >/dev/null
  docker run --rm --entrypoint python3 -v "$PWD/config:/config" $HA /config/history.py
  docker start crosshatch-ha >/dev/null; up
fi
docker logs --since 60s crosshatch-ha 2>&1 | grep -iE "crosshatch|ERROR" | grep -v "not been tested" | cut -c1-240 | head
