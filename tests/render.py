import sys, time, uuid
from app.importers import load_dieline
from app.geometry import build_silhouette
from app.nesting import *
from app.exporters import *
kind, mode, effort, out = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
grain = (sys.argv[5], sys.argv[6]) if len(sys.argv) > 6 else ("any","any")
sheet = (float(sys.argv[7]), float(sys.argv[8])) if len(sys.argv) > 8 else (700,1000)
d=load_dieline(f"tests/samples/{kind}.svg",open(f"tests/samples/{kind}.svg","rb").read())
mp=d.mm_paths()
cut=[(p,c) for p,c,k in mp if d.groups[k].role=="cut"]
sil,_=build_silhouette(cut)
spec=SheetSpec(sheet[0],sheet[1],gripper=12,tail=5,left=5,right=5,bar=8,bar_edge="tail")
opts=NestOptions(gap=3,mode=mode,effort=effort,sheet_grain=grain[0],carton_grain=grain[1])
r=nest(sil,spec,opts)
paths=[(p,c,d.groups[k].role) for p,c,k in mp]
L=Layout("x",kind,spec,opts,r.placements,sil,paths,r.method,r.seconds,r.notes)
ok,mg,iss=verify(sil,r.placements,spec,opts.gap); L.min_gap=mg
L.stats=compute_stats(L)
print(L.stats, r.notes, ok)
open(out+".pdf","wb").write(export_pdf(L))
open(out+".svg","wb").write(export_svg(L)); open(out+".dxf","wb").write(export_dxf(L)); open(out+".csv","wb").write(export_csv(L))
import pymupdf
pm=pymupdf.open(out+".pdf")[0].get_pixmap(dpi=70); pm.save(out+".png")
