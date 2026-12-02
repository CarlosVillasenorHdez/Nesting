import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.importers import load_dieline
from app.geometry import build_silhouette
from app.fold import analyse, glue_grooves
S = os.path.join(os.path.dirname(__file__), "samples")
for f in ["ste.svg", "rte.dxf", "pacdora_like.pdf", "mid_rte.svg", "ste.pdf"]:
    d = load_dieline(f, open(os.path.join(S, f), "rb").read())
    mp = d.mm_paths()
    cut = [(p, c) for p, c, k in mp if d.groups[k].role == "cut"]
    cr = [(p, c) for p, c, k in mp if d.groups[k].role == "crease"]
    sil, _ = build_silhouette(cut)
    r = analyse(sil, cr)
    print(f, "panels", len(r["panels"]), "steps", [(s["key"], len(s["panels"])) for s in r["steps"]], "glue", r["glue"], "root", r["root"], r["warnings"])
    print("   ", [(p["name"], p["role"], p["area"]) for p in r["panels"]])
    if r["glue"] is not None:
        g = glue_grooves(r["panels"][r["glue"]]["poly"], 3, 45, 2)
        print("    grooves:", len(g))
