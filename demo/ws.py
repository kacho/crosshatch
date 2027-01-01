"""Small helper for the demo home: python3 ws.py service domain name '{json}'"""
import json, sys, urllib.request, urllib.parse, os
B = "http://127.0.0.1:8124"; L = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".login.json")))
def post(p, d, tok=None, form=False):
    h = {"Content-Type": "application/x-www-form-urlencoded" if form else "application/json"}
    if tok: h["Authorization"] = "Bearer " + tok
    return json.loads(urllib.request.urlopen(urllib.request.Request(B + p, (urllib.parse.urlencode(d) if form else json.dumps(d)).encode(), h)).read())
token = lambda: post("/auth/token", {"grant_type": "refresh_token", "refresh_token": L["refresh_token"], "client_id": L["client_id"]}, form=True)["access_token"]
def states():
    r = urllib.request.Request(B + "/api/config", headers={"Authorization": "Bearer " + token()})
    return json.loads(urllib.request.urlopen(r, timeout=5).read())["state"]
if __name__ == "__main__" and sys.argv[1] == "states": print("ready" if states() == "RUNNING" else "starting")
elif __name__ == "__main__": post(f"/api/services/{sys.argv[2]}/{sys.argv[3]}", json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}, token()); print("ok")
