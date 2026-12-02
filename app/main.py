"""NestBox - web API for folding-carton die nesting."""
from __future__ import annotations

import os
import re
import uuid
from collections import OrderedDict
from typing import Literal

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import exporters as ex
from .geometry import ROLES, UNIT_MM, build_silhouette
from . import fold as fold_mod
from .importers import ImportError_, load_dieline
from .nesting import NestOptions, Part, SheetSpec, nest, rot_geom, verify

MAX_UPLOAD = 40 * 1024 * 1024
BASE = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(os.path.dirname(BASE), "static")

app = FastAPI(title="NestBox", version="0.1.0")


class LRU(OrderedDict):
    def __init__(self, cap):
        super().__init__()
        self.cap = cap

    def put(self, k, v):
        self[k] = v
        self.move_to_end(k)
        while len(self) > self.cap:
            self.popitem(last=False)


DIELINES = LRU(40)
LAYOUTS = LRU(100)


# --------------------------------------------------------------------------- helpers
def _path_d(pts, closed):
    d = "M" + " L".join(f"{x:.3f},{y:.3f}" for x, y in pts)
    return d + (" Z" if closed else "")


def _dieline_json(d):
    mp = d.mm_paths()
    by_group = {k: [] for k in d.groups}
    for pts, closed, k in mp:
        by_group[k].append(_path_d(pts, closed))
    w, h = d.size_mm()
    return {
        "id": d.id,
        "name": d.name,
        "source": d.source,
        "unit": next((k for k, v in UNIT_MM.items() if abs(v - d.unit_mm) < 1e-9), "custom"),
        "unit_guess": d.unit_guess,
        "size_mm": [round(w, 2), round(h, 2)],
        "warnings": d.warnings,
        "groups": [
            {"key": g.key, "label": g.label, "color": g.color, "dashed": g.dashed, "role": g.role,
             "count": g.count, "length_mm": round(g.length * d.unit_mm, 1), "kind": g.kind, "locked": g.locked,
             "d": " ".join(by_group[g.key])}
            for g in d.groups.values()
        ],
    }


def _get_dieline(did):
    d = DIELINES.get(did)
    if d is None:
        raise HTTPException(404, "Dieline not found (the server may have restarted). Upload the file again.")
    return d


# --------------------------------------------------------------------------- API
@app.post("/api/upload")
async def upload(file: UploadFile = File(...)):
    data = await file.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "File too large (max 40 MB).")
    try:
        d = load_dieline(file.filename or "dieline.svg", data)
    except ImportError_ as e:
        raise HTTPException(400, str(e))
    except Exception as e:  # malformed files
        raise HTTPException(400, f"Could not read the file: {e}")
    DIELINES.put(d.id, d)
    return _dieline_json(d)


class UnitReq(BaseModel):
    unit: Literal["mm", "cm", "m", "in", "pt", "px"]


@app.post("/api/dielines/{did}/units")
def set_units(did: str, req: UnitReq):
    d = _get_dieline(did)
    d.unit_mm = UNIT_MM[req.unit]
    return _dieline_json(d)


class DesignReq(BaseModel):
    dieline_id: str
    roles: dict[str, str] = {}
    carton_grain: Literal["x", "y", "any"] = "any"
    quantity: int = Field(0, ge=0, le=100_000_000)
    max_up: int = Field(0, ge=0, le=10_000)
    use_bleed: bool = True
    glue_flap: str = "auto"                 # "auto" | "none" | panel index as text
    grooves: bool = False                   # generate glue grooves (zurcos) on the glue flap
    groove_pitch: float = Field(3.0, ge=0.5, le=50)
    groove_angle: float = Field(45.0, ge=-90, le=180)
    groove_margin: float = Field(2.0, ge=0, le=30)


class FoldReq(BaseModel):
    roles: dict[str, str] = {}
    glue_flap: str = "auto"
    grooves: bool = False
    groove_pitch: float = Field(3.0, ge=0.5, le=50)
    groove_angle: float = Field(45.0, ge=-90, le=180)
    groove_margin: float = Field(2.0, ge=0, le=30)


def _glue_arg(v):
    v = (v or "auto").strip().lower()
    if v in ("auto", "none"):
        return v
    try:
        return int(v)
    except ValueError:
        return "auto"


def _fold_model(d, roles, glue, grooves=None):
    for k, r in roles.items():
        if k in d.groups and r in ROLES:
            d.groups[k].role = r
    mp = d.mm_paths()
    cut = [(p, c) for p, c, k in mp if d.groups[k].role == "cut"]
    if not cut:
        raise HTTPException(400, "no cut group")
    sil, _w = build_silhouette(cut)
    cr = [(p, c) for p, c, k in mp if d.groups[k].role == "crease"]
    model = fold_mod.analyse(sil, cr, _glue_arg(glue))
    gr = []
    if grooves and model.get("glue") is not None:
        gp = model["panels"][model["glue"]]
        gr = fold_mod.glue_grooves(gp["poly"], grooves["pitch"], grooves["angle"], grooves["margin"])
    model["grooves"] = [[[round(x, 3), round(y, 3)] for x, y in seg] for seg in gr]
    model["file_grooves"] = " ".join(_path_d(p, c) for p, c, k in mp if d.groups[k].role == "groove")
    return model, gr


@app.post("/api/dielines/{did}/fold")
def fold(did: str, req: FoldReq):
    d = _get_dieline(did)
    g = {"pitch": req.groove_pitch, "angle": req.groove_angle, "margin": req.groove_margin} if req.grooves else None
    model, _gr = _fold_model(d, req.roles, req.glue_flap, g)
    return model


class NestReq(BaseModel):
    designs: list[DesignReq] = Field(min_length=1, max_length=6)
    sheet_w: float = Field(gt=10, le=5000)
    sheet_h: float = Field(gt=10, le=5000)
    gripper: float = Field(0, ge=0, le=1000)
    tail: float = Field(0, ge=0, le=1000)
    left: float = Field(0, ge=0, le=1000)
    right: float = Field(0, ge=0, le=1000)
    bar: float = Field(0, ge=0, le=1000)
    bar_edge: Literal["gripper", "tail", "none"] = "tail"
    gap: float = Field(3, ge=0, le=100)
    sheet_grain: Literal["w", "h", "any"] = "any"
    rot_step: Literal[90, 45, 30, 15, 5] = 90
    mode: Literal["auto", "rect", "shape"] = "auto"
    effort: Literal["fast", "normal", "thorough"] = "normal"
    center: bool = True
    resolution: float = Field(0, ge=0, le=5)
    price_per_m2: float = Field(0, ge=0, le=1e6)


def _d(pts, closed):
    return _path_d(pts, closed)


def _neighbours(polys, reach, per=5):
    from shapely.ops import nearest_points
    from shapely.strtree import STRtree

    tree = STRtree(polys)
    out = []
    for i, g in enumerate(polys):
        nn = []
        for j in tree.query(g.buffer(reach)):
            if int(j) == i:
                continue
            dist = g.distance(polys[int(j)])
            if dist <= reach:
                p, q = nearest_points(g, polys[int(j)])
                nn.append({"j": int(j), "d": round(dist, 3), "p": [round(p.x, 3), round(p.y, 3)], "q": [round(q.x, 3), round(q.y, 3)]})
        nn.sort(key=lambda r: r["d"])
        b = g.bounds
        out.append({"bbox": [round(v, 3) for v in b], "nn": nn[:per]})
    return out


@app.post("/api/nest")
def run_nest(req: NestReq):
    from shapely import affinity
    from shapely.ops import unary_union

    spec = SheetSpec(req.sheet_w, req.sheet_h, req.gripper, req.tail, req.left, req.right, req.bar, req.bar_edge)
    ux0, uy0, ux1, uy1 = spec.usable()
    if ux1 - ux0 <= 1 or uy1 - uy0 <= 1:
        raise HTTPException(400, "The margins leave no usable area on the sheet.")
    parts, ldesigns, notes, gen_grooves = [], [], [], []
    for dr in req.designs:
        d = _get_dieline(dr.dieline_id)
        for k, r in dr.roles.items():
            if k in d.groups and r in ROLES:
                d.groups[k].role = r
        mp = d.mm_paths()
        cut = [(p, c) for p, c, k in mp if d.groups[k].role == "cut"]
        if not cut:
            raise HTTPException(400, f"“{d.name}”: no line group is assigned the 'cut' role.")
        try:
            cut_sil, warns = build_silhouette(cut)
        except ValueError as e:
            raise HTTPException(400, f"“{d.name}”: {e}")
        notes += [f"{d.name}: {w}" for w in warns]
        pack = cut_sil
        bleed = [(p, c) for p, c, k in mp if d.groups[k].role == "bleed"]
        if dr.use_bleed and bleed:
            try:
                bsil, bw = build_silhouette(bleed)
                pack = unary_union([cut_sil, bsil])
                if pack.geom_type != "Polygon":
                    pack = pack.convex_hull
                notes.append(f"{d.name}: spacing is measured from the bleed outline.")
            except ValueError:
                pass
        parts.append(Part(sil=pack, name=d.name, carton_grain=dr.carton_grain, quantity=dr.quantity, max_up=dr.max_up,
                          net_area=cut_sil.area))
        paths = [(p, c, d.groups[k].role) for p, c, k in mp if d.groups[k].role in ("cut", "crease", "perf", "bleed", "groove")]
        gen_grooves.append("")
        if dr.grooves:
            try:
                _m, gr = _fold_model(d, {}, dr.glue_flap, {"pitch": dr.groove_pitch, "angle": dr.groove_angle, "margin": dr.groove_margin})
                if gr:
                    paths += [(seg, False, "groove") for seg in gr]
                    gen_grooves[-1] = " ".join(_path_d(seg, False) for seg in gr)
                    notes.append(f"{d.name}: {len(gr)} glue-groove lines generated on the glue flap.")
                else:
                    notes.append(f"{d.name}: no glue flap found, grooves not generated (choose the flap manually).")
            except Exception as e:  # noqa: BLE001
                notes.append(f"{d.name}: grooves skipped ({e}).")
        ldesigns.append(ex.LayoutDesign(name=d.name, sil=pack, cut_sil=cut_sil, paths=paths, carton_grain=dr.carton_grain,
                                        quantity=dr.quantity, max_up=dr.max_up))
    opts = NestOptions(gap=req.gap, sheet_grain=req.sheet_grain, mode=req.mode, effort=req.effort, center=req.center,
                       resolution=req.resolution, rot_step=req.rot_step)
    res = nest(parts, spec, opts)
    L = ex.Layout(id=uuid.uuid4().hex[:12], spec=spec, opts=opts, placements=res.placements, designs=ldesigns,
                  method=res.method, seconds=res.seconds, notes=notes + list(res.notes), price_per_m2=req.price_per_m2)
    sils = [p.sil for p in parts]
    _ok, L.min_gap, _iss = verify(sils, res.placements, spec, opts.gap)
    L.stats = ex.compute_stats(L)
    if not res.placements:
        L.notes.append("No cartons fit inside the usable area. Check the sheet size, margins and units.")
    LAYOUTS.put(L.id, L)

    polys = [affinity.translate(rot_geom(sils[p.design], p.rot), p.tx, p.ty) for p in res.placements]
    info = _neighbours(polys, max(30.0, 3 * req.gap)) if polys else []
    outlines = []
    for ld in ldesigns:
        geoms = ld.cut_sil.geoms if hasattr(ld.cut_sil, "geoms") else [ld.cut_sil]
        outlines.append(" ".join(_d(list(g.exterior.coords), True) for g in geoms))
    return {
        "layout_id": L.id,
        "stats": L.stats,
        "notes": L.notes,
        "outlines": outlines,
        "grooves": gen_grooves,
        "usable": [ux0, uy0, ux1, uy1],
        "placements": [dict(design=p.design, rot=round(p.rot, 4), tx=round(p.tx, 4), ty=round(p.ty, 4), **info[i])
                       for i, p in enumerate(res.placements)],
    }


def _safe(name):
    return re.sub(r"[^A-Za-z0-9._-]+", "_", name)[:60] or "layout"


@app.get("/api/layouts/{lid}/export/{fmt}")
def export(lid: str, fmt: Literal["pdf", "dxf", "svg", "csv"]):
    L = LAYOUTS.get(lid)
    if L is None:
        raise HTTPException(404, "Layout not found. Run the nesting again.")
    fn = f"{_safe(L.name)}_{L.spec.width:g}x{L.spec.height:g}_{len(L.placements)}up"
    if fmt == "pdf":
        body, mt = ex.export_pdf(L), "application/pdf"
    elif fmt == "dxf":
        body, mt = ex.export_dxf(L), "application/dxf"
    elif fmt == "svg":
        body, mt = ex.export_svg(L), "image/svg+xml"
    else:
        body, mt = ex.export_csv(L), "text/csv"
    return Response(body, media_type=mt, headers={"Content-Disposition": f'attachment; filename="{fn}.{fmt}"'})


@app.get("/")
def index():
    return FileResponse(os.path.join(STATIC, "index.html"))


app.mount("/static", StaticFiles(directory=STATIC), name="static")
