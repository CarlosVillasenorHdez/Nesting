"""Shallow boxes (small H): the body row must be the strip of side panels, not the lid column."""
from fastapi.testclient import TestClient
from app.main import app
c = TestClient(app)
for P in ({"L": 200, "W": 150, "H": 40}, {"L": 120, "W": 120, "H": 20}, {"L": 90, "W": 60, "H": 160}):
    g = c.post("/api/box/generate", json={"template": "tuck_end", "params": P, "name": "t"}).json()["dieline"]
    f = c.post(f"/api/dielines/{g['id']}/fold", json={"roles": {x["key"]: x["role"] for x in g["groups"]}, "glue_flap": "auto"}).json()
    roles = [q["role"] for q in f["panels"]]
    assert f["body_angle"] == 90.0 and roles.count("glue") == 1 and roles.count("dust") == 4 and roles.count("tuck") == 2, (P, f["body_angle"], {r: roles.count(r) for r in set(roles)})
    assert f["panels"][f["glue"]]["area"] < 3000 and not f["warnings"], (P, f["warnings"])
print("FOLD SHALLOW OK")
# the same die drawn at a different scale (file units set wrong) must still fold the same way
import os
r = c.post("/api/upload", files={"file": ("Test_Nesting.pdf", open(os.path.join(os.path.dirname(__file__), "samples", "Test_Nesting.pdf"), "rb"))}).json()
roles = {g["key"]: g["role"] for g in r["groups"]}
base = c.post(f"/api/dielines/{r['id']}/fold", json={"roles": roles, "glue_flap": "auto"}).json()
c.post(f"/api/dielines/{r['id']}/units", json={"unit": "mm"})
big = c.post(f"/api/dielines/{r['id']}/fold", json={"roles": roles, "glue_flap": "auto"}).json()
names = lambda f: [q["role"] for q in f["panels"]]
assert names(base) == names(big) and len(big["panels"]) == 13 and big["panels"][big["glue"]]["name"] == "P5", (len(big["panels"]), names(big))
print("FOLD SCALE OK")
