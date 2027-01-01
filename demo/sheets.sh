#!/bin/sh
# sheets.sh l  ->  contact sheets of all light screens (d = dark)
cd "$(dirname "$0")"; s=$1
docker run --rm -v "$PWD:/d" -w /d/shots --entrypoint sh ghcr.io/home-assistant/home-assistant:2026.12.4 -c "
python3 ../sheet.py S-$s-1.png 3 $s-overview.png $s-map.png $s-energy.png $s-activity.png $s-history.png $s-calendar.png &
python3 ../sheet.py S-$s-2.png 3 $s-media.png $s-todo.png $s-settings.png $s-devices.png $s-entities.png $s-areas.png &
python3 ../sheet.py S-$s-3.png 3 $s-automations.png $s-autoedit.png $s-system.png $s-updates.png $s-logs.png $s-tools.png &
python3 ../sheet.py S-$s-4.png 3 $s-toolsact.png $s-profile.png $s-people.png $s-marketplace.png &
python3 ../sheet.py S-$s-5.png 3 $s-m-light.png $s-m-lightcolor.png $s-m-climate.png $s-m-climate2.png $s-m-cover.png $s-m-fan.png $s-m-mediaplayer.png $s-m-lock.png $s-m-alarm.png &
python3 ../sheet.py S-$s-6.png 3 $s-m-vacuum.png $s-m-humidifier.png $s-m-boiler.png $s-m-weather.png $s-m-sensor.png $s-m-update.png $s-m-switch.png $s-m-valve.png $s-m-siren.png &
python3 ../sheet.py S-$s-7.png 3 $s-m-mower.png $s-m-search.png $s-m-menu.png $s-m-edit.png $s-m-notif.png & wait"
