import time, math
from app.importers import load_dieline
from app.geometry import build_silhouette
from app import nesting as N
d=load_dieline("tests/samples/ste.svg",open("tests/samples/ste.svg","rb").read())
cut=[(p,c) for p,c,k in d.mm_paths() if d.groups[k].role=="cut"]
sil,_=build_silhouette(cut)
spec=N.SheetSpec(700,1000,gripper=12,tail=5,left=5,right=5,bar=8,bar_edge="tail")
ux0,uy0,ux1,uy1=spec.usable(); Uw,Uh=ux1-ux0,uy1-uy0
res=0.5; gap=3
Gw=int((Uw+gap)/res); Gh=int((Uh+gap)/res)
t=time.time(); ctx=N.Ctx(sil,[0,90,180,270],gap,res); print("ctx",time.time()-t)
step=int(5/res)
for fam in N._families([0,90,180,270]):
    t=time.time()
    c=N._lattice_candidates(ctx,fam,step,2.1,time.time()+100)
    t1=time.time()-t
    t=time.time()
    sc=sorted(((N._best_shift(ctx,l,Gw,Gh,3)[0],l) for l in c),key=lambda x:-x[0])
    print(fam,"cands",len(c),f"{t1:.1f}s score {time.time()-t:.1f}s", [(s,l.ax,l.cx,l.cy,l.parts[1:]) for s,l in sc[:2]])
