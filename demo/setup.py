"""First start of the demo home: makes the test login and keeps it in .login.json (never in git)."""
import json, secrets, time, urllib.request, urllib.parse, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
B = "http://127.0.0.1:8124"; C = B + "/"
def call(path, data=None, token=None, form=False):
    h = {"Content-Type": "application/x-www-form-urlencoded" if form else "application/json"}
    if token: h["Authorization"] = "Bearer " + token
    body = None if data is None else (urllib.parse.urlencode(data) if form else json.dumps(data)).encode()
    r = urllib.request.urlopen(urllib.request.Request(B + path, body, h), timeout=30).read()
    return json.loads(r) if r else None
pw = secrets.token_urlsafe(18)
code = call("/api/onboarding/users", {"client_id": C, "name": "Alex", "username": "demo", "password": pw, "language": "en"})["auth_code"]
t = call("/auth/token", {"client_id": C, "grant_type": "authorization_code", "code": code}, form=True)
fd = os.open(".login.json", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
os.write(fd, json.dumps({"username": "demo", "password": pw, "client_id": C, "refresh_token": t["refresh_token"]}).encode())
a = t["access_token"]
call("/api/onboarding/core_config", {}, a); call("/api/onboarding/analytics", {}, a)
call("/api/onboarding/integration", {"client_id": C, "redirect_uri": C + "?auth_callback=1"}, a)
s = call("/api/states", token=a)
print(len(s), "entities"); print("\n".join(f"{x['entity_id']} = {x['state']}" for x in s))
# Home Assistant writes the login down only once it has fully started. Stopped before that, it forgets it
def saved():
    try: return t["refresh_token"] in open("config/.storage/auth").read()
    except OSError: return False
for _ in range(180):
    if saved(): break
    time.sleep(1)
else: raise SystemExit("The login was not saved. Delete demo/config and start again.")
print("ready")
