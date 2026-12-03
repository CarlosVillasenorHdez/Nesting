"""Bleed generation: a dieline without bleed gets an outward contour."""
from fastapi.testclient import TestClient
from app.main import app
c = TestClient(app)
d = c.post("/api/box/generate", json={"template": "tray", "params": {"L": 200, "W": 150, "H": 40}, "name": "T"}).json()["dieline"]
paths = c.get(f"/api/dielines/{d['id']}/paths").json()
assert not any(p["g"] == "bleed" for p in paths)
r = c.post("/api/box/bleed", json={"name": "T", "paths": paths, "mm": 3}); assert r.status_code == 200, r.text
j = r.json(); bl = [p for p in j["paths"] if p["g"] == "bleed"]; assert len(bl) == 1 and bl[0]["closed"]
cut = [pt for p in j["paths"] if p["g"] == "cut" for pt in p["pts"]]; b = bl[0]["pts"]
w = lambda pts, i: (min(p[i] for p in pts), max(p[i] for p in pts))
for i in (0, 1):
    assert abs((w(cut, i)[0] - w(b, i)[0]) - 3) < 0.05 and abs((w(b, i)[1] - w(cut, i)[1]) - 3) < 0.05, (i, w(cut, i), w(b, i))
assert min(p[0] for p in b) >= -0.001 and min(p[1] for p in b) >= -0.001
# repeating replaces instead of stacking
r2 = c.post("/api/box/bleed", json={"name": "T", "paths": j["paths"], "mm": 5}).json(); assert sum(p["g"] == "bleed" for p in r2["paths"]) == 1
assert c.post("/api/box/bleed", json={"name": "T", "paths": paths, "mm": 0}).status_code == 422
nb = [g for g in r2["dieline"]["groups"] if g["role"] == "bleed"]; assert nb, r2["dieline"]["groups"]
print("BLEED OK")
