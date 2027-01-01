"""Writes a made-up day of history into the demo database. The demo must be stopped."""
import sqlite3, math, time, random
random.seed(4); d = sqlite3.connect("/config/home-assistant_v2.db"); now = time.time()
def meta(e):
    r = d.execute("select metadata_id from states_meta where entity_id=?", (e,)).fetchone()
    return r[0] if r else d.execute("insert into states_meta(entity_id) values(?)", (e,)).lastrowid
def attrs(m):
    r = d.execute("select attributes_id from states where metadata_id=? and attributes_id not null order by state_id desc limit 1", (m,)).fetchone(); return r[0] if r else None
def put(e, rows):
    m = meta(e); a = attrs(m); d.execute("delete from states where metadata_id=? and last_updated_ts<?", (m, now - 60))
    for t, s in rows: d.execute("insert into states(state,metadata_id,attributes_id,last_updated_ts,last_changed_ts,origin_idx) values(?,?,?,?,?,0)", (s, m, a, t, t))
d.execute("update states set old_state_id=null")
for e, amp, ph, ends in (("sensor.indoor_temperature", 1.1, 0, 21.4), ("sensor.bedroom_temperature", .9, 2, 19.2), ("sensor.office_temperature", 1.6, 4, 22.8)):
    wave = lambda i: amp * math.sin(i / 15 + ph)      # the line has to end at the value the sensor shows now
    put(e, [(now - 90000 + i * 900, f"{ends + wave(i) - wave(98) + random.uniform(-.1, .1) * (i < 97):.1f}") for i in range(99)])
def flip(e, a, b, hours): put(e, [(now - h * 3600, a if k % 2 == 0 else b) for k, h in enumerate(hours)])
flip("light.ceiling_lights", "off", "on", (25, 18.5, 16, 7, 5.5, 2)); flip("lock.front_door", "locked", "unlocked", (25, 17, 16.6, 9, 8.8, 4, 3.8))
flip("binary_sensor.movement_backyard", "off", "on", (25, 20, 19.7, 13, 12.6, 8, 7.2, 1)); flip("media_player.living_room", "off", "playing", (25, 21, 18, 3))
d.commit(); print("history written")
