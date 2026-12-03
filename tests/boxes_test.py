import sys; sys.path.insert(0, ".")
from app import boxes
from app.fold import analyse
from app.geometry import *
from shapely.geometry import LineString, Polygon
for k in boxes.TEMPLATES:
    p, paths = boxes.generate(k, {})
    d = boxes.paths_to_dieline(k, paths)
    cuts = [pa for pa in paths if pa["g"] == "cut"]
    ext = [Polygon(pa["pts"]) for pa in cuts]
    assert len([e for e in ext if e.is_valid]) == len(ext), (k, "invalid cut ring")
    sil = silhouette = None
    from app.main import _fold_model
    m, _ = _fold_model(d, {}, "auto", None)
    print(f"{k:12s} size={d.size_mm()[0]:.0f}x{d.size_mm()[1]:.0f} cutrings={len(cuts)} panels={len(m['panels'])} steps={[s['key'] if isinstance(s,dict) else s for s in m['steps']]} warn={m['warnings']}")
print("BOXES OK")
