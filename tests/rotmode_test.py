"""Per-design rotation policy: grain / flip (0-180) / fixed (as drawn) / free, with grain checks in the verification."""
from fastapi.testclient import TestClient
from app.main import app
c = TestClient(app)
g = c.post("/api/box/generate", json={"template": "tray", "params": {"L": 200, "W": 150, "H": 40}, "name": "T"}).json()["dieline"]["id"]
base = dict(sheet_w=720, sheet_h=1020, gripper=12, tail=8, left=8, right=8, gap=3, effort="fast", sheet_grain="w")
def run(mode, cg="x", **kw):
    r = c.post("/api/nest", json={**base, **kw, "designs": [{"dieline_id": g, "carton_grain": cg, "rot_mode": mode}]}); assert r.status_code == 200, r.text
    j = r.json(); angs = sorted({round(p["rot"] % 360) for p in j["placements"]}); d = j["stats"]["designs"][0]
    v = c.post(f"/api/layouts/{j['layout_id']}/verify", json={}).json(); ck = {x["id"]: x for x in v["checks"]}
    return j, angs, d, ck
j, a, d, ck = run("grain"); print("grain", a, j["stats"]["cartons_per_sheet"]); assert set(a) <= {0, 180} and d["allowed_rotations"] == [0, 180] and ck["grain"]["status"] == "ok" and ck["rotpolicy"]["status"] == "ok"
j, a, d, ck = run("fixed"); print("fixed", a, j["stats"]["cartons_per_sheet"]); assert a == [0] and d["allowed_rotations"] == [0] and ck["grain"]["status"] == "ok"
j, a, d, ck = run("flip"); print("flip", a); assert set(a) <= {0, 180}
j, a, d, ck = run("free"); print("free", a, j["stats"]["cartons_per_sheet"], ck["grain"]["status"]); assert d["allowed_rotations"] == [0, 90, 180, 270]
# a fixed orientation that contradicts the grain must be reported, not hidden
j, a, d, ck = run("fixed", cg="y"); print("fixed vs grain:", ck["grain"]["status"]); assert ck["grain"]["status"] == "fail"
# free rotation on purpose against the grain -> warning, not failure
j, a, d, ck = run("free", cg="y"); print("free vs grain:", ck["grain"]["status"], a); assert ck["grain"]["status"] in ("warn", "ok")
# no grain on the drawing while the sheet has grain -> warning naming the design
j, a, d, ck = run("grain", cg="any"); assert ck["grain"]["status"] == "warn" and "T" in ck["grain"]["detail"], ck["grain"]
j, a, d, ck = run("grain"); assert sum(d["rotations_used"].values()) == d["count"], d
print("ROTMODE OK")
