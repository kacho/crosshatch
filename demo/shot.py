"""Takes screenshots of the demo home. Jobs come as JSON: [{name,path,w,h,dpr,dark,js,wait,clip}]"""
import json, sys, urllib.request, urllib.parse, time
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
B = "http://crosshatch-ha:8123"; L = json.load(open("/w/demo/.login.json"))
t = json.loads(urllib.request.urlopen(B + "/auth/token", urllib.parse.urlencode({"grant_type": "refresh_token", "refresh_token": L["refresh_token"], "client_id": L["client_id"]}).encode()).read())
tokens = json.dumps({**t, "refresh_token": L["refresh_token"], "hassUrl": B, "clientId": L["client_id"], "expires": int(time.time() * 1000) + 1700000})
DEEP = """window.deep=(s,r=document)=>{const o=[...r.querySelectorAll(s)];for(const e of r.querySelectorAll('*'))if(e.shadowRoot)o.push(...deep(s,e.shadowRoot));return o};
window.more=id=>document.querySelector('home-assistant').dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));"""
jobs = json.load(open(sys.argv[1]))
def run(part):
    with sync_playwright() as p:
        open_ = {}
        for j in part:
            e = j.get("browser", "chromium"); b = open_[e] = open_.get(e) or getattr(p, e).launch()
            c = b.new_context(viewport={"width": j.get("w", 1280), "height": j.get("h", 900)}, device_scale_factor=j.get("dpr", 1), color_scheme="dark" if j.get("dark") else "light", reduced_motion="reduce")
            c.add_init_script(f"localStorage.setItem('hassTokens',{json.dumps(tokens)});" + DEEP)
            g = c.new_page(); errs = []
            if j.get("block"): g.route("**/crosshatch.js*", lambda r: r.abort())
            g.on("pageerror", lambda e: errs.append(str(e)[:200]))
            g.goto(B + j.get("path", "/"), wait_until="load"); g.wait_for_timeout(j.get("load", 3500))
            out = g.evaluate(j["js"]) if j.get("js") else None
            g.wait_for_timeout(j.get("wait", 1500))
            if j.get("rect"): x, y, w, h = g.evaluate(j["rect"]); j["clip"] = {"x": round(x), "y": round(y), "width": round(w), "height": round(h)}  # whole pixels
            g.screenshot(path=f"/w/demo/shots/{j['name']}.png", **({"clip": j["clip"]} if j.get("clip") else {}))
            print(j["name"], out if out is not None else "", errs or "", flush=True); c.close()
n = min(3, len(jobs))
with ThreadPoolExecutor(n) as x: list(x.map(run, [jobs[i::n] for i in range(n)]))
