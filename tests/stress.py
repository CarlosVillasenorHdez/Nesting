import time, math, numpy as np
from shapely.geometry import Polygon, box, Point
from shapely import affinity
from app.geometry import build_silhouette
from app.nesting import *
import sys; sys.path.insert(0,"tests")
from make_samples import dieline

def check(name, sil, spec, opts, expect_min=None):
    t=time.time(); r=nest(sil,spec,opts); dt=time.time()-t
    ux0,uy0,ux1,uy1=spec.usable()
    # independent exact check
    polys=[affinity.translate(rot_geom(sil,p.rot),p.tx,p.ty) for p in r.placements]
    for g in polys: assert g.bounds[0]>=ux0-1e-6 and g.bounds[1]>=uy0-1e-6 and g.bounds[2]<=ux1+1e-6 and g.bounds[3]<=uy1+1e-6, "outside usable"
    mg=min((polys[i].distance(polys[j]) for i in range(len(polys)) for j in range(i+1,len(polys))), default=None)
    if mg is not None: assert mg>=opts.gap-1e-6, f"spacing {mg}"
    rots=sorted({p.rot for p in r.placements}); allowed=allowed_rotations(opts)
    assert set(rots)<=set(allowed), (rots, allowed)
    print(f"{name:42s} n={len(r.placements):3d} {r.method:5s} {dt:5.1f}s rots={rots} min_gap={None if mg is None else round(mg,2)} {r.notes[:1]}")
    if expect_min is not None: assert len(r.placements)>=expect_min, f"expected >= {expect_min}"
    return r

S=SheetSpec(700,1000,gripper=12,tail=5,left=5,right=5)
S2=SheetSpec(700,1000,gripper=10,tail=10,left=8,right=8,bar=10,bar_edge="gripper")
fast=lambda **k: NestOptions(effort="fast",**k)

o,c=dieline("ste"); ste=Polygon(o)
# 1 oversize
big=box(0,0,800,1200); check("oversize carton", big, S, fast(gap=3), 0)
# 2 barely fits one
check("fits exactly once (690x975)", box(0,0,690,975), S, fast(gap=0), 1)
# 3 gap 0
check("STE gap=0", ste, S, fast(gap=0))
# 4 bar at gripper, grain constraints
for g in (("h","y"),("w","y"),("h","x"),("w","x")):
    check(f"STE grain sheet={g[0]} carton={g[1]} bar@gripper", ste, S2, fast(gap=3,sheet_grain=g[0],carton_grain=g[1]))
# 5 tiny many-up carton
o,c=dieline("rte",L=30,W=20,H=45); tiny=Polygon(o)
check("tiny RTE (many-up) normal", tiny, S, NestOptions(effort="normal",gap=2), 40)
# 6 round tray (circle-like) -> shape should beat rect
circ=Point(0,0).buffer(60,quad_segs=16)
r=check("circle d=120", circ, S, NestOptions(effort="fast",gap=3))
# 7 L-shaped part
L=Polygon([(0,0),(200,0),(200,60),(60,60),(60,180),(0,180)])
check("L-shape", L, S, NestOptions(effort="fast",gap=3), 20)
# 8 open cut contour from many separate segments (build_silhouette)
segs=[(np.array([o[i],o[(i+1)%len(o)]]),False) for i in range(len(o))]
sil,w=build_silhouette(segs); print("separate segments -> silhouette area",round(sil.area), "expected",round(Polygon(o).area), w)
assert abs(sil.area-Polygon(o).area)<1
# 9 outline with 0.3mm gaps
segs=[]
for i in range(len(o)):
    a,b=np.array(o[i]),np.array(o[(i+1)%len(o)]); d=(b-a); L_=np.hypot(*d); u=d/L_
    segs.append((np.array([a+u*0.15,b-u*0.15]),False))
sil,w=build_silhouette(segs); print("gappy outline ->",round(sil.area),"expected",round(Polygon(o).area),w)
# 10 window inside carton (hole) -> exterior only
outer=[(0,0),(100,0),(100,60),(0,60)]; win=[(30,20),(70,20),(70,40),(30,40)]
sil,w=build_silhouette([(np.array(outer+[outer[0]]),True),(np.array(win+[win[0]]),True)]); print("with window -> area",sil.area,"(expected 6000)")
print("ALL OK")
