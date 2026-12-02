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
from .importers import ImportError_, load_dieline
from .nesting import NestOptions, SheetSpec, nest, verify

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
             "count": g.count, "length_mm": round(g.length * d.unit_mm, 1), "d": " ".join(by_group[g.key])}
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


class NestReq(BaseModel):
    dieline_id: str
    roles: dict[str, str] = {}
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
    carton_grain: Literal["x", "y", "any"] = "any"
    mode: Literal["auto", "rect", "shape"] = "auto"
    effort: Literal["fast", "normal", "thorough"] = "normal"
    center: bool = True
    resolution: float = Field(0, ge=0, le=5)
    price_per_m2: float = Field(0, ge=0, le=1e6)


@app.post("/api/nest")
def run_nest(req: NestReq):
    d = _get_dieline(req.dieline_id)
    for k, r in req.roles.items():
        if k in d.groups and r in ROLES:
            d.groups[k].role = r
    mp = d.mm_paths()
    cut = [(p, c) for p, c, k in mp if d.groups[k].role == "cut"]
    if not cut:
        raise HTTPException(400, "No layer is assigned the 'cut' role.")
    try:
        sil, warns = build_silhouette(cut)
    except ValueError as e:
        raise HTTPException(400, str(e))
    spec = SheetSpec(req.sheet_w, req.sheet_h, req.gripper, req.tail, req.left, req.right, req.bar, req.bar_edge)
    ux0, uy0, ux1, uy1 = spec.usable()
    if ux1 - ux0 <= 1 or uy1 - uy0 <= 1:
        raise HTTPException(400, "The margins leave no usable area on the sheet.")
    opts = NestOptions(gap=req.gap, sheet_grain=req.sheet_grain, carton_grain=req.carton_grain, mode=req.mode,
                       effort=req.effort, center=req.center, resolution=req.resolution)
    res = nest(sil, spec, opts)
    paths = [(p, c, d.groups[k].role) for p, c, k in mp if d.groups[k].role in ("cut", "crease", "perf")]
    L = ex.Layout(id=uuid.uuid4().hex[:12], name=d.name, spec=spec, opts=opts, placements=res.placements, sil=sil,
                  paths=paths, method=res.method, seconds=res.seconds, notes=list(res.notes) + warns,
                  price_per_m2=req.price_per_m2)
    _ok, L.min_gap, _iss = verify(sil, res.placements, spec, opts.gap)
    L.stats = ex.compute_stats(L)
    if not res.placements:
        L.notes.append("No cartons fit inside the usable area. Check the sheet size, margins and units.")
    LAYOUTS.put(L.id, L)

    outline = sil.geoms if hasattr(sil, "geoms") else [sil]
    outline_d = " ".join(_path_d(list(g.exterior.coords), True) for g in outline)
    return {
        "layout_id": L.id,
        "stats": L.stats,
        "notes": L.notes,
        "outline_d": outline_d,
        "usable": [ux0, uy0, ux1, uy1],
        "placements": [{"rot": p.rot, "tx": round(p.tx, 4), "ty": round(p.ty, 4)} for p in L.placements],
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
