"""Fills the demo home with rooms, friendly names, a dashboard and a day of history. Runs inside the container."""
import asyncio, json, aiohttp, sys
L = json.load(open("/config/login.json")); B = "http://localhost:8123"
ROOMS = {"Living room": "mdi:sofa", "Kitchen": "mdi:silverware-fork-knife", "Bedroom": "mdi:bed-king", "Bathroom": "mdi:bathtub", "Office": "mdi:desk", "Entrance": "mdi:key-variant", "Garden": "mdi:flower", "Garage": "mdi:garage"}
NAMES = {
 "light.ceiling_lights": ("Ceiling", "Living room"), "light.living_room_rgbww_lights": ("Floor lamp", "Living room"), "light.kitchen_lights": ("Counter", "Kitchen"),
 "light.bed_light": ("Bedside", "Bedroom"), "light.office_rgbw_lights": ("Desk lamp", "Office"), "light.entrance_color_white_lights": ("Hallway", "Entrance"),
 "climate.ecobee": ("Studio", "Garage"), "climate.heating": ("Heating", "Living room"), "climate.hvac": ("Aircon", "Office"), "climate.heatpump": ("Heat pump", "Garage"),
 "cover.living_room_window": ("Blinds", "Living room"), "cover.bedroom_curtains": ("Curtains", "Bedroom"), "cover.garage_door": ("Garage door", "Garage"), "cover.kitchen_window": ("Kitchen blind", "Kitchen"),
 "fan.living_room_fan": ("Fan", "Living room"), "fan.ceiling_fan": ("Ceiling fan", "Bedroom"), "lock.front_door": ("Front door", "Entrance"), "lock.kitchen_door": ("Back door", "Kitchen"),
 "media_player.living_room": ("Television", "Living room"), "media_player.bedroom": ("Bedroom speaker", "Bedroom"), "media_player.walkman": ("Record player", "Living room"),
 "vacuum.demo_vacuum_0_ground_floor": ("Robot vacuum", "Living room"), "binary_sensor.movement_backyard": ("Movement", "Garden"), "binary_sensor.basement_floor_wet": ("Water leak", "Bathroom"),
 "sensor.outside_temperature": ("Outside", "Garden"), "sensor.outside_humidity": ("Humidity", "Garden"), "sensor.power_consumption": ("Power", "Garage"), "sensor.carbon_dioxide": ("Air quality", "Living room"),
 "switch.decorative_lights": ("Fairy lights", "Garden"), "switch.ac": ("Coffee machine", "Kitchen"), "alarm_control_panel.security": ("Alarm", "Entrance"), "humidifier.humidifier": ("Humidifier", "Bedroom"),
 "lawn_mower.my_lawn_mower": ("Lawn mower", "Garden"), "valve.front_garden": ("Sprinklers", "Garden"), "weather.demo_weather_south": ("Weather", "Garden"), "water_heater.demo_water_heater_celsius": ("Boiler", "Bathroom")}
T = lambda e, **k: {"type": "tile", "entity": e, "grid_options": {"columns": 6, "rows": 1}, **k}
H = lambda t, i, **k: {"type": "heading", "heading": t, "icon": i, **k}
def dash(area):
    home = [
     [H("Right now", "mdi:flash", badges=[{"type": "button", "icon": "mdi:power", "text": "All off", "tap_action": {"action": "none"}}]),
      T("light.ceiling_lights"), T("media_player.living_room"), T("climate.heating"), T("light.bed_light"), T("lock.front_door"), T("cover.living_room_window"),
      H("Favourites", "mdi:star"), *[T(f"scene.{s}", hide_state=True) for s in ("bright", "dinner", "movie", "evening", "night", "welcome")],
      H("Today", "mdi:chart-line"), {"type": "history-graph", "entities": ["sensor.indoor_temperature", "sensor.bedroom_temperature"], "hours_to_show": 24, "grid_options": {"columns": 12}}],
     [H("Climate", "mdi:thermometer"), {"type": "thermostat", "entity": "climate.heating", "grid_options": {"columns": 12}},
      {"type": "weather-forecast", "entity": "weather.outdoors", "show_current": True, "show_forecast": True, "forecast_type": "daily", "grid_options": {"columns": 12}}],
     [H("Rooms", "mdi:floor-plan"), *[{"type": "area", "area": area[r], "display_type": "compact", "vertical": True, "sensor_classes": [], "grid_options": {"columns": 4, "rows": 2}} for r in list(ROOMS)[:6]],
      H("Lights", "mdi:lightbulb-group"), {"type": "tile", "entity": "light.ceiling_lights", "features": [{"type": "light-brightness"}], "grid_options": {"columns": 12}},
      {"type": "tile", "entity": "cover.bedroom_curtains", "features": [{"type": "cover-open-close"}], "grid_options": {"columns": 6}}, {"type": "tile", "entity": "fan.ceiling_fan", "features": [{"type": "fan-speed"}], "grid_options": {"columns": 6}},
      T("vacuum.demo_vacuum_0_ground_floor"), T("sensor.garden_light")]]
    more = [
     [H("Charts", "mdi:chart-line"), {"type": "history-graph", "title": "Temperature", "entities": ["sensor.indoor_temperature", "sensor.bedroom_temperature", "sensor.office_temperature"], "hours_to_show": 24, "grid_options": {"columns": 12}},
      {"type": "history-graph", "title": "Today", "entities": [{"entity": "light.ceiling_lights", "name": "Ceiling"}, {"entity": "lock.front_door", "name": "Front door"}, {"entity": "binary_sensor.movement_backyard", "name": "Garden"}, {"entity": "media_player.living_room", "name": "Television"}], "hours_to_show": 20, "grid_options": {"columns": 12}}],
     [H("Readings", "mdi:gauge"), {"type": "gauge", "entity": "sensor.carbon_dioxide", "name": "Air quality", "needle": False, "min": 0, "max": 100, "grid_options": {"columns": 6}}, {"type": "gauge", "entity": "sensor.outside_humidity", "name": "Humidity", "needle": True, "segments": [{"from": 0, "color": "#4caf50"}, {"from": 50, "color": "#ff9800"}, {"from": 80, "color": "#f44336"}], "min": 0, "max": 100, "grid_options": {"columns": 6}},
      {"type": "sensor", "entity": "sensor.indoor_temperature", "graph": "line", "grid_options": {"columns": 6}}, {"type": "tile", "entity": "sensor.office_temperature", "features": [{"type": "trend-graph"}], "grid_options": {"columns": 6}},
      {"type": "entities", "title": "Kitchen", "entities": [{"entity": "light.kitchen_lights", "name": "Counter"}, {"entity": "switch.ac", "name": "Coffee machine", "icon": "mdi:coffee"}, {"entity": "number.volume", "name": "Radio volume"}, {"entity": "cover.garage_door", "name": "Garage door"}, {"entity": "lock.kitchen_door", "name": "Back door"}, {"entity": "sensor.power_consumption", "name": "Power"}], "grid_options": {"columns": 12}}],
     [H("More cards", "mdi:cards"), {"type": "media-control", "entity": "media_player.living_room", "grid_options": {"columns": 12}}, {"type": "alarm-panel", "entity": "alarm_control_panel.security", "grid_options": {"columns": 12}},
      {"type": "light", "entity": "light.kitchen_lights", "grid_options": {"columns": 6}}, {"type": "button", "entity": "switch.decorative_lights", "grid_options": {"columns": 6, "rows": 3}},
      {"type": "markdown", "content": "**Markdown** with a [link](/) and `code`.\n\n<ha-alert alert-type='warning'>Water the plants</ha-alert>\n<ha-alert alert-type='error'>Filter is full</ha-alert>", "grid_options": {"columns": 12}}]]
    v = lambda t, p, i, s: {"title": t, "path": p, "icon": i, "type": "sections", "max_columns": 3, "sections": [{"type": "grid", "cards": c} for c in s],
        "badges": [{"type": "entity", "entity": e, "show_name": n, "show_state": True, "show_icon": True} for e, n in (("sensor.indoor_temperature", False), ("sensor.outside_humidity", False), ("lock.front_door", True), ("switch.decorative_lights", True))]}
    return {"views": [v("Home", "home", "mdi:home", home), v("Cards", "cards", "mdi:view-dashboard", more)]}
async def main():
    async with aiohttp.ClientSession() as s:
        t = (await (await s.post(B + "/auth/token", data={"grant_type": "refresh_token", "refresh_token": L["refresh_token"], "client_id": L["client_id"]})).json())["access_token"]
        async with s.ws_connect(B + "/api/websocket", max_msg_size=0) as w:
            await w.receive_json(); await w.send_json({"type": "auth", "access_token": t}); await w.receive_json(); n = 0
            async def call(type, **k):
                nonlocal n; n += 1; await w.send_json({"id": n, "type": type, **k})
                while True:
                    r = await w.receive_json()
                    if r.get("id") == n and r["type"] == "result":
                        if not r["success"]: print("!", type, k.get("entity_id", ""), r["error"]["message"])
                        return r.get("result")
            have = {}
            for a in await call("config/area_registry/list"):
                r = next((r for r in ROOMS if r.lower() == a["name"].lower()), None)
                if r: have[r] = a["area_id"]; await call("config/area_registry/update", area_id=a["area_id"], name=r, icon=ROOMS[r])
            for r, i in ROOMS.items():
                if r not in have: have[r] = (await call("config/area_registry/create", name=r, icon=i))["area_id"]
            for e, (name, room) in NAMES.items(): await call("config/entity_registry/update", entity_id=e, name=name, area_id=have[room])
            if not any(d["url_path"] == "harbour-house" for d in await call("lovelace/dashboards/list")):
                await call("lovelace/dashboards/create", url_path="harbour-house", title="Harbour House", icon="mdi:lighthouse", show_in_sidebar=True, require_admin=False, mode="storage")
            for d in await call("lovelace/dashboards/list"):
                if d["url_path"] == "harbour-house": await call("lovelace/dashboards/update", dashboard_id=d["id"], icon="mdi:home", title="Home")
            for e, label in (("sensor.indoor_temperature", "Indoors"), ("sensor.bedroom_temperature", "Bedroom"), ("sensor.office_temperature", "Office")): await call("config/entity_registry/update", entity_id=e, name=label)
            await call("lovelace/config/save", url_path="harbour-house", config=dash(have))
            if not any(x["domain"] == "crosshatch" for x in await call("config_entries/get")):
                h = {"Authorization": "Bearer " + t}
                f = await (await s.post(B + "/api/config/config_entries/flow", json={"handler": "crosshatch"}, headers=h)).json()
                print((await (await s.post(f"{B}/api/config/config_entries/flow/{f['flow_id']}", json={}, headers=h)).json()).get("type"))
            await call("call_service", domain="frontend", service="set_theme", service_data={"name": "Crosshatch", "name_dark": "Crosshatch"})
            await call("call_service", domain="light", service="turn_off", target={"entity_id": "light.bed_light"})
            await call("frontend/set_user_data", key="sidebar", value={"panelOrder": ["harbour-house", "map", "energy", "logbook", "history", "calendar", "media-browser", "todo"], "hiddenPanels": ["home", "lovelace"]})
            await call("frontend/set_user_data", key="core", value={"default_panel": "harbour-house"})
            print("home ready")
asyncio.run(main())
