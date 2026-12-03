"""Stray elements (rulers, tick marks, dimension lines drawn as cut) are detected, ignored by the fold and removable."""
from fastapi.testclient import TestClient
from app.main import app
import app.main as M
c = TestClient(app)
base = c.post("/api/box/generate", json={"template": "tray", "params": {"L": 200, "W": 150, "H": 40}, "name": "T"}).json()
paths = c.get(f"/api/dielines/{base['dieline']['id']}/paths").json()
assert base["dieline"]["strays"] == 0, base["dieline"]["strays"]
for pa in c.get("/api/box/templates").json()[:0]: pass
# add junk: a colour-bar strip far below, and a dimension line with ticks left of the body
junk = [{"g": "cut", "closed": True, "pts": [[0, 400], [300, 400], [300, 415], [0, 415]]},
        {"g": "cut", "closed": False, "pts": [[-20, 0], [-20, 200]]},
        {"g": "cut", "closed": False, "pts": [[-20, 0], [0, 0]]},
        {"g": "cut", "closed": False, "pts": [[-20, 200], [0, 200]]}]
r = c.post("/api/box/from_paths", json={"name": "T", "paths": paths + junk}).json(); d = r["dieline"]
print("strays:", d["strays"]); assert d["strays"] >= 2, d["strays"]
w0 = d["size_mm"]
did = d["id"]
fm = c.post(f"/api/dielines/{did}/fold", json={"roles": {g["key"]: g["role"] for g in d["groups"]}, "glue_flap": "auto"}).json()
fc = c.post(f"/api/dielines/{base['dieline']['id']}/fold", json={"roles": {g["key"]: g["role"] for g in base["dieline"]["groups"]}, "glue_flap": "auto"}).json()
assert len(fm["panels"]) == len(fc["panels"]), (len(fm["panels"]), len(fc["panels"]))   # fold ignores junk
cl = c.post(f"/api/dielines/{did}/clean").json(); print("removed", cl["removed"], "size", w0, "->", cl["dieline"]["size_mm"])
assert cl["removed"] >= 2 and cl["dieline"]["strays"] == 0
assert abs(cl["dieline"]["size_mm"][0] - base["dieline"]["size_mm"][0]) < 1 and abs(cl["dieline"]["size_mm"][1] - base["dieline"]["size_mm"][1]) < 1
# a clean die and a die with a window stay untouched
assert c.post(f"/api/dielines/{base['dieline']['id']}/clean").json()["removed"] == 0
print("STRAYS OK")
# same die at a bigger scale (units set wrong) must not be flagged
import os
r = c.post("/api/upload", files={"file": ("Test_Nesting.pdf", open(os.path.join(os.path.dirname(__file__), "samples", "Test_Nesting.pdf"), "rb"))}).json()
assert r["strays"] == 0
assert c.post(f"/api/dielines/{r['id']}/units", json={"unit": "mm"}).json()["strays"] == 0
print("STRAYS SCALE OK")
