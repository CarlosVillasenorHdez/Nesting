"""CAM engine: router + laser G-code from a nesting layout; checks for bed, tool gap, holes, tabs; GRBL syntax sanity."""
import os, re, sys, json, requests
B = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
r = requests.post(B + "/api/upload", files={"file": open(os.path.join(S, "rte.dxf"), "rb")}).json(); did = r["id"]
body = {"designs": [{"dieline_id": did, "roles": {g["key"]: g["role"] for g in r["groups"]}, "rot_mode": "free"}], "sheet_w": 600, "sheet_h": 400, "gripper": 5, "tail": 5, "left": 5, "right": 5, "gap": 8, "effort": "fast", "mode": "shape"}
o = requests.post(B + "/api/nest", json=body).json(); lid = o["layout_id"]; print("up", len(o["placements"]))
def cam(**kw):
    p = {"machine": "router", "bed_w": 600, "bed_h": 400}; p.update(kw)
    x = requests.post(f"{B}/api/layouts/{lid}/cam", json=p); assert x.status_code == 200, x.text; return x.json()
a = cam(); g = a["gcode"].splitlines(); print(a["stats"], a["status"]); [print(" ", c["status"], c["id"], c["detail"][:90]) for c in a["checks"]]
assert g[2].startswith("G21 G90") and any(l.startswith("M3 S") for l in g) and g[-1] == "M30" and "M5" in g
assert all(re.match(r"^(\(.*\)|[GM]\d+.*)$", l) for l in g), [l for l in g if not re.match(r"^(\(.*\)|[GM]\d+.*)$", l)][:3]
zs = [float(m.group(1)) for l in g for m in [re.match(r"G1 Z(-?[\d.]+)", l)] if m]; assert min(zs) >= -3.2 - 1e-6 and a["stats"]["tabs"] > 0 and a["stats"]["minutes"] > 0
assert a["stats"]["bbox"][0] >= -0.01
# bed too small -> fail
b = cam(bed_w=100, bed_h=100); assert b["status"] == "fail" and any(c["id"] == "bed" and c["status"] == "fail" for c in b["checks"])
# tool wider than the gap between parts -> fail
c = cam(tool_dia=12); assert any(c_["id"] == "gap" and c_["status"] == "fail" for c_ in c["checks"]), [c_ for c_ in c["checks"] if c_["id"] == "gap"]
# no tabs -> warn
d = cam(tabs=False); assert d["stats"]["tabs"] == 0 and any(c_["id"] == "tabs" and c_["status"] == "warn" for c_ in d["checks"])
# laser
l = cam(machine="laser"); lg = l["gcode"].splitlines(); print(l["stats"], l["status"]); assert "M4 S0" in lg and "M8" in lg and lg[-1] == "M2" and any("S1000" in x for x in lg) and any("S200" in x for x in lg)
assert not any(x.startswith("M3") for x in lg)
# unknown layout
assert requests.post(f"{B}/api/layouts/deadbeef/cam", json={}).status_code in (404, 410)
print("CAM OK")

# ---- die-board mode (slots for steel rules)
job = requests.get(B + f"/api/layouts/{lid}/camjob").json()
def post(body): return requests.post(B + "/api/cam/job", json={"job": job, "profile": body})
die = {"machine": "laser", "mode": "die", "bed_w": 2000, "bed_h": 2000, "cut_power": 100, "cut_speed": 30, "cut_passes": 1, "kerf": 0.7, "rule_cut": 0.71, "rule_crease": 1.05, "rule_perf": 0.71, "bridge_pitch": 60, "bridge_w": 2.0}
r = post(die); assert r.status_code == 200, r.text; r = r.json()
g = r["gcode"]; assert "DIE BOARD" in g and g.count("\n") > 50 and "M4 S0" in g and g.strip().endswith("M2"), g[:200]
assert r["stats"]["tabs"] > 0 and r["stats"]["mode"] == "die"
ids = {c["id"]: c["status"] for c in r["checks"]}
assert ids["slot"] == "warn", ids          # 1.05 crease rule > 0.7 kerf -> two parallel passes
assert ids["bridges"] == "ok" and ids["bed"] == "ok", ids
assert {c["id"]: c["status"] for c in post(dict(die, machine="router")).json()["checks"]}["tool"] == "fail"
assert {c["id"]: c["status"] for c in post(dict(die, kerf=1.2)).json()["checks"]}["slot"] == "fail"
r4 = post(dict(die, mirror=True)).json(); assert r4["gcode"] != g and "MIRRORED" in r4["gcode"]
print("DIE MODE OK", r["stats"])
