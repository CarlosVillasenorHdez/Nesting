import sys, time
sys.path.insert(0, "tests")
import numpy as np
from shapely.geometry import Polygon, Point
from make_samples import dieline
from app.nesting import *

def mk(kind, **kw):
    o, c = dieline(kind, **kw); return Polygon(o)

def run(name, parts, spec, opts, expect=None):
    t = time.time(); r = nest(parts, spec, opts); dt = time.time() - t
    sils = [p.sil for p in parts]
    ok, mg, iss = verify(sils, r.placements, spec, opts.gap)
    assert ok, iss
    cnt = {}
    for p in r.placements: cnt[p.design] = cnt.get(p.design, 0) + 1
    tilt = sum(1 for p in r.placements if abs(p.rot % 90) > 1e-9)
    print(f"{name:44s} total={len(r.placements):3d} per_design={cnt} tilted={tilt} {r.method} {dt:5.1f}s min_gap={None if mg is None else round(mg,2)} {r.notes[:2]}")
    if expect: assert len(r.placements) >= expect, expect
    return r

S = SheetSpec(700, 1000, gripper=12, tail=5, left=5, right=5, bar=8, bar_edge="tail")
A = mk("ste"); B = mk("rte", L=60, W=40, H=110); C = mk("ste", L=45, W=28, H=80)
fast = lambda **k: NestOptions(effort="fast", **k)

run("single STE (expect 10-11)", [Part(A, "A")], S, fast(gap=3), 10)
run("single STE + free rot 15deg", [Part(A, "A")], S, fast(gap=3, rot_step=15), 10)
run("two designs A+B, no quantities", [Part(A, "A"), Part(B, "B")], S, fast(gap=3), 8)
run("A+B quantities 3000:3000", [Part(A, "A", quantity=3000), Part(B, "B", quantity=3000)], S, fast(gap=3))
run("A+B quantities 1000:5000", [Part(A, "A", quantity=1000), Part(B, "B", quantity=5000)], S, fast(gap=3))
run("A+B free rot 15deg", [Part(A, "A"), Part(B, "B")], S, fast(gap=3, rot_step=15))
run("A+B+C three designs", [Part(A, "A"), Part(B, "B"), Part(C, "C")], S, fast(gap=3))
run("A+B max_up A=2", [Part(A, "A", max_up=2), Part(B, "B")], S, fast(gap=3))
run("A+B rect mode", [Part(A, "A"), Part(B, "B")], S, fast(gap=3, mode="rect"))
run("A+B grain h/y", [Part(A, "A", carton_grain="y"), Part(B, "B", carton_grain="y")], S, fast(gap=3, sheet_grain="h"))
print("ENGINE OK")
