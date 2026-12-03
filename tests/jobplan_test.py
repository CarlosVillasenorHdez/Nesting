"""Grouping comparison for base + lid + sleeve (in-process)."""
from fastapi.testclient import TestClient
from app.main import app
c = TestClient(app)
mk = lambda t, p, n: c.post("/api/box/generate", json={"template": t, "params": p, "name": n}).json()["dieline"]["id"]
ids = [mk("tray", {"L": 200, "W": 150, "H": 40}, "Base"), mk("tray_lid", {"L": 200, "W": 150, "H": 40}, "Tapa"), mk("sleeve", {"L": 200, "W": 150, "H": 50}, "Manga")]
body = dict(designs=[{"dieline_id": i, "quantity": q} for i, q in zip(ids, (1000, 1000, 1000))], sheet_w=720, sheet_h=1020, gripper=12, tail=8, left=8, right=8, gap=3, spoilage_pct=5, setup_sheets=50)
r = c.post("/api/jobplan", json=body); assert r.status_code == 200, r.text
rows = r.json()["rows"]; assert len(rows) == 5, len(rows)            # Bell(3)
assert sum(x["best"] for x in rows) == 1 and rows[0]["best"]
assert any(x["dies"] == 3 and x["overs_total"] < 100 for x in rows)  # separate sheets barely overproduce
for x in rows:
    for g, q in [(g, 1000) for g in x["groups"]]:
        assert all(o >= 0 for o in g["overs"])
assert c.post("/api/jobplan", json={**body, "designs": body["designs"][:1]}).status_code == 400
assert c.post("/api/jobplan", json={**body, "designs": [{**body["designs"][0], "quantity": 0}, body["designs"][1]]}).status_code == 400
body["die_cost"] = 8000; body["sheet_price"] = 12; r = c.post("/api/jobplan", json=body).json()["rows"]
assert all("cost" in x for x in r) and r == sorted(r, key=lambda x: (x["cost"], x["dies"]))
print("JOBPLAN OK")
