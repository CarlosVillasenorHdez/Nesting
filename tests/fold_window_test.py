"""A closed CUT loop fully inside another panel, touching no crease (a drawn-in "ventana"/window,
e.g. a circle converted to Corte in the vector editor) must become a hole of its containing panel
instead of its own orphan, unhinged "panel" -- reported by the user as a floating disc in the 3D
view and an extra, meaningless P# in the 2D panel list. Also covers the new manual role override
("forced"), which lets the user correct any OTHER panel's auto-detected role."""
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from shapely.geometry import Polygon
from app.fold import analyse

W, H = 200.0, 150.0
outline = Polygon([(0, 0), (2 * W, 0), (2 * W, H), (0, H)])
cx, cy, r = W + 40, H / 2, 30
circle = [(cx + r * math.cos(2 * math.pi * k / 64), cy + r * math.sin(2 * math.pi * k / 64)) for k in range(64)]
cut_sil = Polygon(outline.exterior.coords, [circle])
crease = [([(W, 0), (W, H)], False)]

r1 = analyse(cut_sil, crease)
assert len(r1["panels"]) == 2, f"window must be folded into a hole, not counted as its own panel -- got {len(r1['panels'])}"
hole_counts = [len(p.get("holes") or []) for p in r1["panels"]]
assert hole_counts.count(1) == 1, f"exactly one panel should carry the window as a hole, got {hole_counts}"
hp = next(p for p in r1["panels"] if p.get("holes"))
assert len(hp["holes"][0]) in (64, 65), f"the hole ring should be the full circle, got {hp['holes'][0]}"
print("1. an isolated circular cut loop becomes a hole of its containing panel, not a third floating panel -- OK")

r2 = analyse(cut_sil, crease, forced={1: "dust"})
assert any(p["role"] == "dust" for p in r2["panels"]), "forced override to 'dust' should take effect"
print("2. a manual role override (forced) is applied on top of the automatic classification -- OK")

r3 = analyse(cut_sil, crease, forced={1: "glue"})
assert not any(p["role"] == "glue" for p in r3["panels"]), "forced must not accept role 'glue' -- that's the dedicated glue= argument's job"
print("3. forced correctly refuses role 'glue' (glue stays the dedicated mechanism) -- OK")

print("FOLD WINDOW/FORCED-ROLE OK")
