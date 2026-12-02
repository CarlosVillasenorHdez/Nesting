import sys, time
from app.importers import load_dieline
from app.geometry import build_silhouette
from app.nesting import *
kind = sys.argv[1] if len(sys.argv)>1 else "ste"
mode = sys.argv[2] if len(sys.argv)>2 else "auto"
effort = sys.argv[3] if len(sys.argv)>3 else "normal"
d=load_dieline(f"tests/samples/{kind}.svg",open(f"tests/samples/{kind}.svg","rb").read())
cut=[(p,c) for p,c,k in d.mm_paths() if d.groups[k].role=="cut"]
sil,_=build_silhouette(cut)
spec=SheetSpec(700,1000,gripper=12,tail=5,left=5,right=5,bar=8,bar_edge="tail")
for grain in (("any","any"),("h","y"),("w","y")):
    opts=NestOptions(gap=3,mode=mode,effort=effort,sheet_grain=grain[0],carton_grain=grain[1])
    t=time.time(); r=nest(sil,spec,opts)
    print(kind,mode,grain,"->",len(r.placements),r.method,f"{time.time()-t:.1f}s",r.notes)
