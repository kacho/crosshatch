"""Goes through the README's steps on the clean Home Assistant and checks each result."""
import asyncio, aiohttp, secrets, json
B = "http://localhost:8123"; C = B + "/"
async def main():
    async with aiohttp.ClientSession() as s:
        async def post(p, d, t=None, form=False):
            r = await s.post(B + p, **({"data": d} if form else {"json": d}), headers={"Authorization": "Bearer " + t} if t else {}); return await r.json()
        code = (await post("/api/onboarding/users", {"client_id": C, "name": "T", "username": "t", "password": secrets.token_urlsafe(12), "language": "en"}))["auth_code"]
        t = (await post("/auth/token", {"client_id": C, "grant_type": "authorization_code", "code": code}, form=True))["access_token"]
        for x, d in (("core_config", {}), ("analytics", {}), ("integration", {"client_id": C, "redirect_uri": C})): await post("/api/onboarding/" + x, d, t)
        async with s.ws_connect(B + "/api/websocket", max_msg_size=0) as w:
            await w.receive_json(); await w.send_json({"type": "auth", "access_token": t}); await w.receive_json(); n = 0
            async def call(type, **k):
                nonlocal n; n += 1; await w.send_json({"id": n, "type": type, **k})
                while True:
                    r = await w.receive_json()
                    if r.get("id") == n and r["type"] == "result": return r.get("result") if r["success"] else r["error"]
            async def themes(): r = await call("frontend/get_themes"); return sorted(r["themes"]), r["default_theme"], r["default_dark_theme"]
            async def page(): return "/crosshatch/crosshatch.js" in await (await s.get(B + "/")).text()
            svc = lambda d, a, **k: call("call_service", domain=d, service=a, service_data=k)
            ok = lambda name, good: print(("PASS " if good else "FAIL ") + name)
            ok("not there before adding", "Crosshatch" not in (await themes())[0] and not await page())
            f = await post("/api/config/config_entries/flow", {"handler": "crosshatch"}, t); ok("found under Add integration", f.get("type") == "form")
            e = await post("/api/config/config_entries/flow/" + f["flow_id"], {}, t); ok("added with one click", e.get("type") == "create_entry"); eid = e["result"]["entry_id"]
            await asyncio.sleep(.5); ok("in use right after adding", await themes() == (["Crosshatch"], "Crosshatch", "Crosshatch")); ok("script is in the page", await page())
            r = await s.get(B + "/crosshatch/crosshatch.js"); ok("script loads", r.status == 200 and "javascript" in r.headers["content-type"])
            f = await post("/api/config/config_entries/flow", {"handler": "crosshatch"}, t); ok("can't be added twice", f.get("reason") == "single_instance_allowed")
            await svc("frontend", "reload_themes"); await asyncio.sleep(1); ok("survives Reload themes, still the default", await themes() == (["Crosshatch"], "Crosshatch", "Crosshatch"))
            h = {"Authorization": "Bearer " + t}
            await s.post(f"{B}/api/config/config_entries/entry/{eid}/reload", headers=h); await asyncio.sleep(1); ok("survives a reload of the integration", "Crosshatch" in (await themes())[0] and await page())
            ok("still the default after that reload", (await themes())[1:] == ("Crosshatch", "Crosshatch"))
            await svc("frontend", "set_theme", name="default", name_dark="none"); await s.post(f"{B}/api/config/config_entries/entry/{eid}/reload", headers=h); await asyncio.sleep(1)
            ok("doesn't force itself back after you chose another theme", (await themes())[1] == "default")
            await s.delete(f"{B}/api/config/config_entries/entry/{eid}", headers=h); await asyncio.sleep(.5)
            x = await themes(); ok("gone after removing, back to HA's look", x[0] == [] and x[1] == "default" and not await page())
            add = lambda: post("/api/config/config_entries/flow", {"handler": "crosshatch"}, t)
            import os; os.makedirs("/config/themes", exist_ok=True); open("/config/themes/other.yaml", "w").write("Other:\n  primary-color: '#123456'\n")
            await svc("frontend", "reload_themes"); await svc("frontend", "set_theme", name="Other", name_dark="none"); before = (await themes())[1:]
            f = await add(); e = await post("/api/config/config_entries/flow/" + f["flow_id"], {}, t); eid = e["result"]["entry_id"]; await asyncio.sleep(.5)
            await s.post(f"{B}/api/config/config_entries/entry/{eid}/reload", headers=h); await asyncio.sleep(1)
            ok("replaces another default theme, also after a reload", before[0] == "Other" and (await themes())[1:] == ("Crosshatch", "Crosshatch"))
            await s.delete(f"{B}/api/config/config_entries/entry/{eid}", headers=h); await asyncio.sleep(.5)
            ok("removing brings that theme back", (await themes())[1:] == before)
            f = await add(); e = await post("/api/config/config_entries/flow/" + f["flow_id"], {}, t)
            await svc("frontend", "set_theme", name="Crosshatch", name_dark="Crosshatch"); ok("can be added again", "Crosshatch" in (await themes())[0])
            await asyncio.sleep(1); open("/config/t.json", "w").write(json.dumps(t))
asyncio.run(main())
