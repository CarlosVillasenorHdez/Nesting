"""Printability verification: API + tampering tests (in-process, no server needed)."""
import json, sys
sys.path.insert(0, ".")
from fastapi.testclient import TestClient
from app.main import app, LAYOUTS
requests = TestClient(app)   # in-process, so the tests can also tamper with the stored layout
B = ""
S = "tests/samples/Test_Nesting.pdf"
up = requests.post(B + "/api/upload", files={"file": open(S, "rb")}); up.raise_for_status(); did = up.json()["id"]
base = dict(designs=[{"dieline_id": did, "quantity": 5000}], sheet_w=720, sheet_h=1020, gripper=12, tail=8, left=8, right=8, gap=3, sheet_grain="w", effort="fast")
r = requests.post(B + "/api/nest", json=base); r.raise_for_status(); lid = r.json()["layout_id"]; ups = len(r.json()["placements"])
print("ups", ups)
fails = 0
def ok(c, m):
    global fails
    print(("OK   " if c else "FAIL ") + m); fails += (not c)
v = requests.post(f"{B}/api/layouts/{lid}/verify", json={"press": {"min_gripper": 10, "max_w": 750}, "run": {"spoilage_pct": 5, "setup_sheets": 100}}); v.raise_for_status(); v = v.json()
for c in v["checks"]: print(" ", c["status"], c["id"], "-", c["detail"][:110])
ok(v["verdict"] in ("ok", "warn"), "engine layout verifies (verdict=%s)" % v["verdict"])
ok(v["ups"] == ups, "ups match")
ok(v["plan"]["sheets_good"] == -(-5000 // ups), "sheets good = ceil(qty/ups)")
ok(v["plan"]["sheets_to_buy"] == -(-(v["plan"]["sheets_good"] * 105) // 100) + 100 or v["plan"]["sheets_to_buy"] >= v["plan"]["sheets_good"] + 100, "sheets to buy include spoilage + make-ready")
ok(v["die"]["cut_m"] > 0, "cut length > 0")
v2 = requests.post(f"{B}/api/layouts/{lid}/verify", json={"press": {"min_gripper": 30}}).json()
ok(v2["verdict"] == "fail" and any(c["id"] == "press" and c["status"] == "fail" for c in v2["checks"]), "press gripper limit detected")
v3 = requests.post(f"{B}/api/layouts/{lid}/verify", json={"press": {"min_die_gap": 6}}).json()
ok(any(c["id"] == "spacing" and c["status"] == "fail" for c in v3["checks"]), "die maker spacing minimum detected")
# tamper: move a placement out of the sheet and overlap another -> must fail
import copy
L = LAYOUTS.get(lid); L2 = copy.deepcopy(L)
L2.placements[0].tx += 5000
from app import verify as vfy
t = vfy.build_report(L2, {}); ok(t["verdict"] == "fail" and any(c["id"] == "inside" and c["status"] == "fail" for c in t["checks"]), "out-of-sheet placement is caught")
L3 = copy.deepcopy(L); L3.placements[1].tx, L3.placements[1].ty, L3.placements[1].rot = L3.placements[0].tx + 5, L3.placements[0].ty + 5, L3.placements[0].rot
t = vfy.build_report(L3, {}); ok(any(c["id"] == "overlap" and c["status"] == "fail" for c in t["checks"]), "overlap is caught")
L4 = copy.deepcopy(L); L4.opts.sheet_grain = "w"; L4.designs[0].carton_grain = "x"; L4.placements[0].rot = 90
t = vfy.build_report(L4, {}); ok(any(c["id"] == "grain" and c["status"] == "fail" for c in t["checks"]), "grain violation is caught")
for f in ("pdf", "csv", "json"):
    e = requests.post(f"{B}/api/layouts/{lid}/verify/{f}", json={"job": {"name": "Job 1", "client": "ACME", "engineer": "X", "lang": "es"}, "run": {"spoilage_pct": 5}}); 
    ok(e.status_code == 200 and len(e.content) > 200, f"export {f} ({len(e.content)} bytes)")
    if f == "pdf": open("/tmp/verify.pdf", "wb").write(e.content)
p = requests.post(f"{B}/api/layouts/{lid}/probe"); ok(p.status_code == 200, "probe " + json.dumps(p.json())[:200])
print("FAILS", fails); sys.exit(1 if fails else 0)
