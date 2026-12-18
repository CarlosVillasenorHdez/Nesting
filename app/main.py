"""NestBox - web API for folding-carton die nesting."""
from __future__ import annotations

import sys
import os
import re
import uuid
import datetime
from collections import OrderedDict
from typing import Literal

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.gzip import GZipMiddleware
from .cam import CamProfile
from pydantic import BaseModel, Field

from . import exporters as ex
import numpy as np
from .geometry import ROLES, UNIT_MM, build_cut_regions, build_silhouette, find_strays
from . import boxes, fold as fold_mod, jobplan, remnants, stock, vision, verify as vfy
from .shapes import make_shape
from shapely.geometry import Polygon
from .importers import ImportError_, load_dieline
from .nesting import NestOptions, Part, SheetSpec, nest, rot_geom, verify

MAX_UPLOAD = 40 * 1024 * 1024
BASE = os.path.dirname(os.path.abspath(__file__))
NESTBOX_LITE = os.environ.get("NESTBOX_LITE") == "1"                          # engineering-only build: nesting + PDF/DXF export, no CNC/plan/verify/stock
STATIC = os.path.join(os.path.dirname(BASE), "static_lite" if NESTBOX_LITE else "static")

app = FastAPI(title="NestBox", version="0.1.0")
app.add_middleware(GZipMiddleware, minimum_size=900, compresslevel=5)

# Acceso por "link privado": si se define NESTBOX_ACCESS_KEY (hospedado en la nube, p. ej. Render),
# toda petición necesita esa clave una vez — por ?key=... en la URL o por una cookie que se guarda
# tras la primera visita con la clave correcta. Sin la clave (uso local / .exe de escritorio) este
# candado no hace nada. No es una cuenta de usuario: solo evita que alguien con la URL adivinada
# (o un buscador) entre sin el link que Eticom comparte con ingeniería.
_ACCESS_KEY = os.environ.get("NESTBOX_ACCESS_KEY", "")
_ACCESS_COOKIE = "nb_access"
if _ACCESS_KEY:
    from fastapi import Request
    from fastapi.responses import PlainTextResponse

    @app.middleware("http")
    async def _access_gate(request: Request, call_next):
        if request.url.path in ("/api/health",):
            return await call_next(request)
        key = request.query_params.get("key") or request.cookies.get(_ACCESS_COOKIE)
        if key != _ACCESS_KEY:
            return PlainTextResponse("Acceso restringido. Pide el link a quien administra NestBox.", status_code=403)
        resp = await call_next(request)
        if request.query_params.get("key") == _ACCESS_KEY:
            resp.set_cookie(_ACCESS_COOKIE, _ACCESS_KEY, max_age=60 * 60 * 24 * 365, httponly=True, samesite="lax")
        return resp


class LRU(OrderedDict):
    def __init__(self, cap):
        super().__init__()
        self.cap = cap

    def put(self, k, v):
        self[k] = v
        self.move_to_end(k)
        while len(self) > self.cap:
            self.popitem(last=False)


import pickle as _pickle
_DL_DIR = os.path.join(boxes.DATA, "cache", "dielines")


def _persist(d):
    """Keep a copy on disk so a server restart does not lose the dielines the open page still refers to."""
    try:
        os.makedirs(_DL_DIR, exist_ok=True)
        with open(os.path.join(_DL_DIR, d.id + ".pkl"), "wb") as f:
            _pickle.dump(d, f)
        files = sorted((os.path.join(_DL_DIR, x) for x in os.listdir(_DL_DIR)), key=os.path.getmtime)
        for old in files[:-300]:
            os.remove(old)
    except Exception:
        pass


def _load_persisted(did):
    if not re.fullmatch(r"[0-9a-f]{6,32}", did or ""):
        return None
    try:
        with open(os.path.join(_DL_DIR, did + ".pkl"), "rb") as f:
            return _pickle.load(f)
    except Exception:
        return None


class DielineStore(LRU):
    def put(self, k, v):
        super().put(k, v)
        _persist(v)


_LY_DIR = os.path.join(boxes.DATA, "cache", "layouts")


class LayoutStore(LRU):
    """Layouts also live on disk, so exports/plan/verify keep working after a server restart."""

    def put(self, k, v):
        super().put(k, v)
        try:
            os.makedirs(_LY_DIR, exist_ok=True)
            with open(os.path.join(_LY_DIR, k + ".pkl"), "wb") as f:
                _pickle.dump(v, f)
            files = sorted((os.path.join(_LY_DIR, x) for x in os.listdir(_LY_DIR)), key=os.path.getmtime)
            for old in files[:-200]:
                os.remove(old)
        except Exception:
            pass

    def get(self, k, default=None):
        v = super().get(k)
        if v is None and re.fullmatch(r"[0-9a-f]{6,32}", k or ""):
            try:
                with open(os.path.join(_LY_DIR, k + ".pkl"), "rb") as f:
                    v = _pickle.load(f)
                super().put(k, v)
            except Exception:
                v = None
        return v if v is not None else default


DIELINES = DielineStore(30)       # disk-backed (cache/dielines) and re-creatable from the browser snapshot, so a small memory cap is safe
LAYOUTS = LayoutStore(60)


# --------------------------------------------------------------------------- helpers
def _path_d(pts, closed):
    d = "M" + " L".join(f"{x:.3f},{y:.3f}" for x, y in pts)
    return d + (" Z" if closed else "")


def _dieline_json(d):
    mp = d.mm_paths()
    try:
        stray = set(find_strays(d))
    except Exception:
        stray = set()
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
        "strays": len(stray),
        "stray_d": " ".join(_path_d(mp[i][0], mp[i][1]) for i in sorted(stray)),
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
        d = _load_persisted(did)
        if d is not None:
            DIELINES.put(d.id, d)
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


def _snapshot(d):
    """Complete, self-contained copy of a dieline (JSON). The browser keeps it so the server can be given the dieline back, with the same id,
    after a restart / cold start / read-only hosting — no original file needed (catalogue, designer and edited designs included)."""
    return {"v": 1, "id": d.id, "name": d.name, "source": d.source, "unit_mm": float(d.unit_mm), "unit_guess": d.unit_guess, "warnings": list(d.warnings or []),
            "paths": [{"pts": [[round(float(x), 5), round(float(y), 5)] for x, y in p.pts], "closed": bool(p.closed), "group": p.group} for p in d.paths],
            "groups": [{"key": g.key, "label": g.label, "color": g.color, "dashed": bool(g.dashed), "role": g.role, "names": g.names, "count": int(g.count),
                        "length": float(g.length), "locked": bool(g.locked), "kind": g.kind} for g in d.groups.values()]}


@app.get("/api/dielines/{did}/snapshot")
def dieline_snapshot(did: str):
    return _snapshot(_get_dieline(did))


class SnapReq(BaseModel):
    v: int = 1
    id: str
    name: str = Field("dieline", max_length=200)
    source: str = "svg"
    unit_mm: float = Field(1.0, gt=0, le=1000)
    unit_guess: str = ""
    warnings: list[str] = []
    paths: list[dict] = Field(min_length=1, max_length=20000)
    groups: list[dict] = Field(min_length=1, max_length=500)


@app.post("/api/dielines/restore")
def restore_dieline(req: SnapReq):
    """Re-create a dieline from a browser-held snapshot, under its original id (so layouts, URLs and the open page keep working)."""
    from .geometry import Dieline, DPath, Group
    if not re.fullmatch(r"[0-9a-f]{6,32}", req.id):
        raise HTTPException(400, "Bad dieline id.")
    paths, npts = [], 0
    try:
        for p in req.paths:
            a = np.array(p["pts"], dtype=float)
            if a.ndim != 2 or a.shape[1] != 2 or len(a) < 2 or not np.isfinite(a).all():
                raise ValueError("bad path")
            npts += len(a)
            if npts > 600_000:
                raise ValueError("too many points")
            paths.append(DPath(pts=a, closed=bool(p.get("closed")), group=str(p["group"])))
        groups = {}
        for g in req.groups:
            groups[str(g["key"])] = Group(key=str(g["key"]), label=str(g.get("label", g["key"])), color=str(g.get("color", "#999999")), dashed=bool(g.get("dashed")),
                                          role=g.get("role") if g.get("role") in ROLES else "ignore", names=str(g.get("names", "")), count=int(g.get("count", 0)),
                                          length=float(g.get("length", 0)), locked=bool(g.get("locked")), kind=str(g.get("kind", "")))
    except (KeyError, ValueError, TypeError) as e:
        raise HTTPException(400, f"Invalid snapshot: {e}")
    if any(p.group not in groups for p in paths):
        raise HTTPException(400, "Invalid snapshot: path with unknown group.")
    d = Dieline(id=req.id, name=req.name, source=req.source, paths=paths, groups=groups, unit_mm=req.unit_mm, unit_guess=req.unit_guess, warnings=list(req.warnings))
    DIELINES.put(d.id, d)
    _persist(d)
    return _dieline_json(d)


@app.get("/api/dielines/{did}")
def get_dieline(did: str):
    """Same JSON the upload returned (used to restore the session after a page reload)."""
    return _dieline_json(_get_dieline(did))


@app.post("/api/dielines/{did}/clean")
def clean_dieline(did: str):
    """Remove stray elements (rulers, marks, dimension lines drawn in cut colour) so size, nesting and the 3D fold use only the carton."""
    d = _get_dieline(did)
    drop = set(find_strays(d))
    if not drop:
        return {"removed": 0, "dieline": _dieline_json(d)}
    d.paths = [p for i, p in enumerate(d.paths) if i not in drop]
    for g in d.groups.values():
        ps = [p for p in d.paths if p.group == g.key]
        g.count = len(ps)
        g.length = float(sum(np.hypot(*np.diff(np.vstack([p.pts, p.pts[:1]]) if p.closed else p.pts, axis=0).T).sum() for p in ps))
    d.groups = {k: g for k, g in d.groups.items() if g.count > 0}
    _persist(d)
    return {"removed": len(drop), "dieline": _dieline_json(d)}


@app.post("/api/dielines/{did}/units")
def set_units(did: str, req: UnitReq):
    d = _get_dieline(did)
    d.unit_mm = UNIT_MM[req.unit]
    _persist(d)
    return _dieline_json(d)


class ShapeReq(BaseModel):
    kind: Literal["rect", "rrect", "circle", "ellipse", "slot", "polygon"] = "rect"
    w: float = Field(100, gt=0, le=20000)
    h: float = Field(100, gt=0, le=20000)
    r: float = Field(0, ge=0, le=10000)
    points: list[list[float]] = []


class DesignReq(BaseModel):
    dieline_id: str = ""
    shape: ShapeReq | None = None
    label: str = ""
    roles: dict[str, str] = {}
    carton_grain: Literal["x", "y", "any"] = "any"
    rot_mode: Literal["grain", "flip", "fixed", "free"] = "grain"   # grain: obey the grain rule | flip: 0/180 only | fixed: as drawn | free: any rotation, grain ignored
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
    forced_roles: dict[str, str] = {}       # {panel index as text: root|body|dust|close|tuck|none} -- manual correction, "glue" not accepted here (use glue_flap)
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


def _forced_arg(v):
    out = {}
    for k, r in (v or {}).items():
        try:
            out[int(k)] = r
        except (TypeError, ValueError):
            pass
    return out


def _fold_model(d, roles, glue, grooves=None, forced=None):
    for k, r in roles.items():
        if k in d.groups and r in ROLES:
            d.groups[k].role = r
    stray = set(find_strays(d))
    mp = [m for i, m in enumerate(d.mm_paths()) if i not in stray]
    cut = [(p, c) for p, c, k in mp if d.groups[k].role == "cut"]
    if not cut:
        raise HTTPException(400, "no cut group")
    sil, _w = build_silhouette(cut)
    try:
        # the fold model needs real holes (a drawn-in window) kept as holes, not filled solid like
        # the nesting-oriented silhouette above -- fall back to the solid one if anything goes wrong
        fold_sil, _w2 = build_cut_regions(cut)
    except Exception:
        import logging
        logging.getLogger("uvicorn.error").exception("build_cut_regions failed, falling back to the hole-filled silhouette")
        fold_sil = sil
    cr = [(p, c) for p, c, k in mp if d.groups[k].role == "crease"]
    model = fold_mod.analyse(fold_sil, cr, _glue_arg(glue), _forced_arg(forced))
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
    model, _gr = _fold_model(d, req.roles, req.glue_flap, g, req.forced_roles)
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
    blocked: list[list[list[float]]] = []      # polygons in sheet mm (y up): knots, cracks, damaged zones
    blocked_clear: float = Field(0, ge=0, le=200)
    profile: Literal["press", "material"] = "press"
    sheet_label: str = ""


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


def _build_parts(designs):
    from shapely.ops import unary_union

    parts, ldesigns, notes, gen_grooves = [], [], [], []
    for dr in designs:
        if dr.shape is not None:
            sh = dr.shape
            try:
                poly = make_shape(sh.kind, sh.w, sh.h, sh.r, sh.points)
            except ValueError as e:
                raise HTTPException(400, f"Shape: {e}")
            b = poly.bounds
            name = dr.label or {"rect": "Rect", "rrect": "Rounded", "circle": "Circle", "ellipse": "Ellipse", "slot": "Slot", "polygon": "Polygon"}[sh.kind] + f" {b[2]-b[0]:.0f}×{b[3]-b[1]:.0f}"
            parts.append(Part(sil=poly, name=name, carton_grain=dr.carton_grain, quantity=dr.quantity, max_up=dr.max_up, net_area=poly.area, rot_mode=dr.rot_mode))
            gen_grooves.append("")
            ldesigns.append(ex.LayoutDesign(name=name, sil=poly, cut_sil=poly, paths=[(list(poly.exterior.coords), True, "cut")], carton_grain=dr.carton_grain,
                                            quantity=dr.quantity, max_up=dr.max_up, rot_mode=dr.rot_mode))
            continue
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
                          net_area=cut_sil.area, rot_mode=dr.rot_mode))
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
                                        quantity=dr.quantity, max_up=dr.max_up, rot_mode=dr.rot_mode))
    return parts, ldesigns, notes, gen_grooves


def _blocked_polys(raw):
    out = []
    for pts in raw or []:
        if len(pts) >= 3:
            g = Polygon([(float(x), float(y)) for x, y in pts]).buffer(0)
            if not g.is_empty:
                out += [x for x in (g.geoms if hasattr(g, "geoms") else [g]) if x.geom_type == "Polygon"]
    return out


def _layout(parts, ldesigns, notes, gen_grooves, spec, opts, price, profile="press", label="", blocked=None, fixed=None):
    from shapely import affinity
    from types import SimpleNamespace

    res = nest(parts, spec, opts) if fixed is None else SimpleNamespace(placements=fixed, method="manual", seconds=0.0, notes=[])
    L = ex.Layout(id=uuid.uuid4().hex[:12], spec=spec, opts=opts, placements=res.placements, designs=ldesigns,
                  method=res.method, seconds=res.seconds, notes=list(notes) + list(res.notes), price_per_m2=price,
                  blocked=blocked or [], profile=profile, sheet_label=label)
    sils = [p.sil for p in parts]
    _ok, L.min_gap, _iss = verify(sils, res.placements, spec, opts.gap, blocked=blocked, clear=opts.blocked_clear)
    L.stats = ex.compute_stats(L)
    if not res.placements:
        L.notes.append("Nothing fits inside the usable area. Check the sheet size, margins, units and blocked zones.")
    LAYOUTS.put(L.id, L)
    polys = [affinity.translate(rot_geom(sils[p.design], p.rot), p.tx, p.ty) for p in res.placements]
    info = _neighbours(polys, max(30.0, 3 * opts.gap)) if polys else []
    outlines = []
    for ld in ldesigns:
        geoms = ld.cut_sil.geoms if hasattr(ld.cut_sil, "geoms") else [ld.cut_sil]
        outlines.append(" ".join(_d(list(g.exterior.coords), True) for g in geoms))
    ux0, uy0, ux1, uy1 = spec.usable()
    return L, sils, {
        "layout_id": L.id,
        "stats": L.stats,
        "notes": L.notes,
        "outlines": outlines,
        "grooves": gen_grooves,
        "usable": [ux0, uy0, ux1, uy1],
        "blocked": [[[round(x, 2), round(y, 2)] for x, y in list(b.exterior.coords)[:-1]] for b in (blocked or [])],
        "sheet": [spec.width, spec.height],
        "label": label,
        "placements": [dict(design=p.design, rot=round(p.rot, 4), tx=round(p.tx, 4), ty=round(p.ty, 4), **info[i])
                       for i, p in enumerate(res.placements)],
    }


@app.post("/api/nest")
def run_nest(req: NestReq):
    spec = SheetSpec(req.sheet_w, req.sheet_h, req.gripper, req.tail, req.left, req.right, req.bar, req.bar_edge)
    ux0, uy0, ux1, uy1 = spec.usable()
    if ux1 - ux0 <= 1 or uy1 - uy0 <= 1:
        raise HTTPException(400, "The margins leave no usable area on the sheet.")
    parts, ldesigns, notes, gen = _build_parts(req.designs)
    blocked = _blocked_polys(req.blocked)
    opts = NestOptions(gap=req.gap, sheet_grain=req.sheet_grain, mode=req.mode, effort=req.effort, center=req.center,
                       resolution=req.resolution, rot_step=req.rot_step, blocked=blocked, blocked_clear=req.blocked_clear)
    gap0 = opts.gap
    bw = _bleed_widths(ldesigns)
    has_bleed = any(w > 0 for w in bw)
    # spacing floor from the design's own bleed: when the spacing is measured from the cut line, the bleed of one carton must not reach the next
    # one, so the gap is at least the bleed width; with spacing measured from the bleed outline a small floor absorbs the raster tolerance.
    floor = 0.0
    if has_bleed:
        floor = max([w for w, dr in zip(bw, req.designs) if w > 0 and not dr.use_bleed] + [0.0]) or 0.0
        if any(w > 0 and dr.use_bleed for w, dr in zip(bw, req.designs)):
            floor = max(floor, 0.5)
    if opts.gap < floor - 1e-6:
        opts.gap = round(floor + 0.05, 2)
    from .verify import build_report
    for attempt in range(4):
        _L, _s, resp = _layout(parts, ldesigns, list(notes), gen, spec, opts, req.price_per_m2, req.profile, req.sheet_label, blocked)
        if not has_bleed or not resp["placements"]:
            break
        try:
            chk = next((c for c in build_report(_L)["checks"] if c["id"] == "bleed"), None)
        except Exception:  # noqa: BLE001
            break
        if not chk or chk["status"] != "fail" or "reaches into" not in chk["detail"] or opts.gap >= 25:
            break
        opts.gap = round(max(opts.gap + 1.0, max(bw)), 2)
    if opts.gap > gap0 + 1e-6:
        msg = (f"Spacing raised from {gap0:g} to {opts.gap:g} mm so the bleed of one carton does not reach the next one (a smaller spacing would print over the neighbouring box and fail the printability check).")
        resp["notes"].insert(0, msg); _L.notes.insert(0, msg)
    resp["gap_used"] = opts.gap; resp["gap_requested"] = gap0
    _release_memory()
    return resp


def _release_memory():
    """Nesting builds large temporary rasters / FFT buffers: hand the memory back to the OS after each heavy request."""
    import gc
    gc.collect()
    try:
        import ctypes
        ctypes.CDLL("libc.so.6").malloc_trim(0)
    except Exception:  # noqa: BLE001 - not glibc / not Linux
        pass


def _bleed_widths(ldesigns):
    from .verify import _bleed_geom
    out = []
    for ld in ldesigns:
        try:
            b = _bleed_geom(ld)
            if b is None or b.is_empty:
                out.append(0.0); continue
            from shapely.geometry import Point
            geoms = b.geoms if hasattr(b, "geoms") else [b]
            out.append(max((ld.cut_sil.distance(Point(x, y)) for g in geoms for x, y in g.exterior.segmentize(2.0).coords), default=0.0))
        except Exception:  # noqa: BLE001
            out.append(0.0)
    return out


class EditPl(BaseModel):
    design: int = 0
    rot: float = 0.0
    tx: float = 0.0
    ty: float = 0.0


class EditReq(BaseModel):
    placements: list[EditPl]
    commit: bool = False


@app.get("/api/layouts/{lid}/exists")
def layout_exists(lid: str):
    if LAYOUTS.get(lid) is None:
        raise HTTPException(404, "Layout not found. Calculate the nesting again.")
    return {"ok": True}


@app.post("/api/layouts/{lid}/edit")
def edit_layout(lid: str, req: EditReq):
    """Manual nesting: exact collision / spacing / margin check of hand-edited placements; commit=True stores it as a new layout
    (so every export, the verification and the die-maker drawing use the manual arrangement)."""
    import dataclasses
    from shapely import affinity
    from shapely.ops import unary_union
    from shapely.strtree import STRtree
    from .nesting import Placement

    L = LAYOUTS.get(lid)
    if L is None:
        raise HTTPException(404, "Layout not found. Calculate the nesting again.")
    if len(req.placements) > 600:
        raise HTTPException(400, "Too many pieces.")
    n = len(L.designs)
    pls = [Placement(p.rot, p.tx, p.ty, p.design) for p in req.placements if 0 <= p.design < n]
    sils = [d.sil for d in L.designs]
    polys = [affinity.translate(rot_geom(sils[p.design], p.rot), p.tx, p.ty) for p in pls]
    ux0, uy0, ux1, uy1 = L.spec.usable()
    gap, tol = L.opts.gap, 0.02
    flags = [{"overlap": [], "tight": [], "outside": False, "blocked": False} for _ in pls]
    B = unary_union(L.blocked) if L.blocked else None
    for k, g in enumerate(polys):
        b = g.bounds
        if b[0] < ux0 - tol or b[1] < uy0 - tol or b[2] > ux1 + tol or b[3] > uy1 + tol:
            flags[k]["outside"] = True
        if B is not None and (g.intersects(B) or g.distance(B) < max(L.opts.blocked_clear, 0) - tol):
            flags[k]["blocked"] = True
    min_gap = float("inf")
    if len(polys) > 1:
        tree = STRtree(polys)
        reach = max(gap, 0) + 1.0
        for i, g in enumerate(polys):
            for j in tree.query(g.buffer(reach)):
                j = int(j)
                if j <= i:
                    continue
                h = polys[j]
                if g.intersects(h) and g.intersection(h).area > 0.01:
                    flags[i]["overlap"].append(j); flags[j]["overlap"].append(i); min_gap = min(min_gap, 0.0)
                    continue
                d = g.distance(h)
                min_gap = min(min_gap, d)
                if d < gap - tol:
                    flags[i]["tight"].append(j); flags[j]["tight"].append(i)
    info = _neighbours(polys, max(30.0, 3 * gap)) if polys else []
    resp = {
        "layout_id": L.id,
        "placements": [dict(design=p.design, rot=round(p.rot, 4), tx=round(p.tx, 4), ty=round(p.ty, 4), **info[i]) for i, p in enumerate(pls)],
        "flags": flags,
        "min_gap": None if min_gap == float("inf") else round(min_gap, 3),
        "n_overlap": sum(1 for f in flags if f["overlap"]), "n_outside": sum(1 for f in flags if f["outside"]),
        "n_tight": sum(1 for f in flags if f["tight"]), "n_blocked": sum(1 for f in flags if f["blocked"]),
    }
    if req.commit:
        notes = [x for x in L.notes if not x.startswith("Manual edit")]
        notes.append("Manual edit: the arrangement was changed by hand" + ("" if not (resp["n_overlap"] or resp["n_outside"] or resp["n_tight"]) else " — collisions or spacing problems remain; check before sending to the die maker."))
        L2 = dataclasses.replace(L, id=uuid.uuid4().hex[:12], placements=pls, method="manual", notes=notes, min_gap=resp["min_gap"])
        L2.stats = ex.compute_stats(L2)
        LAYOUTS.put(L2.id, L2)
        resp.update({"layout_id": L2.id, "stats": L2.stats, "notes": L2.notes, "method": "manual"})
    return resp


class ManualReq(NestReq):
    placements: list[EditPl] = []


@app.post("/api/nest_manual")
def nest_manual(req: ManualReq):
    """Start a layout by hand, without running the automatic nesting: the pieces are exactly where the user put them."""
    from .nesting import Placement

    spec = SheetSpec(req.sheet_w, req.sheet_h, req.gripper, req.tail, req.left, req.right, req.bar, req.bar_edge)
    ux0, uy0, ux1, uy1 = spec.usable()
    if ux1 - ux0 <= 1 or uy1 - uy0 <= 1:
        raise HTTPException(400, "The margins leave no usable area on the sheet.")
    parts, ldesigns, notes, gen = _build_parts(req.designs)
    blocked = _blocked_polys(req.blocked)
    opts = NestOptions(gap=req.gap, sheet_grain=req.sheet_grain, mode=req.mode, effort=req.effort, center=req.center,
                       resolution=req.resolution, rot_step=req.rot_step, blocked=blocked, blocked_clear=req.blocked_clear)
    pls = [Placement(p.rot, p.tx, p.ty, p.design) for p in req.placements if 0 <= p.design < len(parts)]
    notes = list(notes) + ["Manual arrangement: no automatic nesting was run."]
    _L, _s, resp = _layout(parts, ldesigns, notes, gen, spec, opts, req.price_per_m2, req.profile, req.sheet_label, blocked, fixed=pls)
    return resp


@app.post("/api/grain_compare")
def grain_compare(req: NestReq):
    """Same job on a sheet with the fibre along the width, along the height, and (reference) with no grain rule."""
    spec = SheetSpec(req.sheet_w, req.sheet_h, req.gripper, req.tail, req.left, req.right, req.bar, req.bar_edge)
    ux0, uy0, ux1, uy1 = spec.usable()
    if ux1 - ux0 <= 1 or uy1 - uy0 <= 1:
        raise HTTPException(400, "The margins leave no usable area on the sheet.")
    blocked = _blocked_polys(req.blocked)
    effort = "normal" if req.effort == "thorough" else req.effort
    rows = []
    for key in ("w", "h", "any"):
        parts, ldesigns, notes, gen = _build_parts(req.designs)
        opts = NestOptions(gap=req.gap, sheet_grain=key, mode=req.mode, effort=effort, center=req.center,
                           resolution=req.resolution, rot_step=req.rot_step, blocked=blocked, blocked_clear=req.blocked_clear)
        L, _s, resp = _layout(parts, ldesigns, notes, gen, spec, opts, req.price_per_m2, req.profile, req.sheet_label, blocked)
        st = resp["stats"]
        rows.append({"key": key, "layout_id": resp["layout_id"], "up": st["cartons_per_sheet"], "per_design": [d["count"] for d in st["designs"]],
                     "usable_pct": st["usable_utilisation_pct"], "sheet_pct": st["sheet_utilisation_pct"], "rotations": st["rotations"],
                     "sheets_per_1000": st.get("sheets_per_1000"), "board_cost_per_1000": st.get("board_cost_per_1000")})
    ruled = [r for r in rows if r["key"] != "any"]
    best = max(ruled, key=lambda r: (r["up"], r["usable_pct"]))
    tie = len({r["up"] for r in ruled}) == 1
    grain_set = any(d.carton_grain != "any" and d.rot_mode in ("grain",) for d in req.designs)
    return {"rows": rows, "best": None if tie else best["key"], "tie": tie, "grain_set": grain_set, "sheet": [req.sheet_w, req.sheet_h]}


class PlanImg(BaseModel):
    design: int = Field(0, ge=0, le=20)
    view: Literal["main", "front", "side", "top"] = "main"
    data: str = Field(max_length=1_200_000)      # base64 JPEG of the closed box, rendered by the browser's 3D view


class PlanInfo(BaseModel):
    client: str = Field("", max_length=120)
    product: str = Field("", max_length=160)
    job: str = Field("", max_length=60)
    die_no: str = Field("", max_length=60)
    maker: str = Field("", max_length=120)
    material: str = Field("", max_length=160)
    tol: str = Field("± 0.2 mm", max_length=40)
    drawn: str = Field("", max_length=40)
    checked: str = Field("", max_length=40)
    approved: str = Field("", max_length=40)
    rev: str = Field("A", max_length=10)
    date: str = Field("", max_length=20)
    dims: str = Field("", max_length=160)
    notes: str = Field("", max_length=1200)
    lang: Literal["es", "en"] = "es"
    paper: Literal["a2", "a3", "tabloid", "legal", "a4", "letter"] = "a3"     # printed paper (landscape); the drawing is scaled to fit
    pos_table: Literal["same", "page"] = "same"                               # position table on the layout sheet (up to 34 cartons) or on its own page
    images: list[PlanImg] = Field([], max_length=20)
    inset: bool = False                                                       # closed-box view on the carton detail sheet (die maker)
    customer: bool = False                                                    # extra product-presentation sheet for the customer
    pose: Literal["closed", "open", "flat", "part"] = "closed"                 # state of the box in the main 3D image
    die_spec_on: bool = True                                                  # add the die specification sheet (the die maker's own fields)
    die_spec: dict[str, str] = Field({}, max_length=24)


@app.post("/api/layouts/{lid}/plan")
def layout_plan(lid: str, info: PlanInfo):
    """Die-maker drawing: sheet layout, positions table and carton details with true dimensions + filled title block."""
    from . import plan as plan_mod
    L = LAYOUTS.get(lid)
    if L is None:
        raise HTTPException(404, "Layout not found (the server may have restarted). Calculate the nesting again.")
    data = plan_mod.die_plan_pdf(L, info.model_dump(), info.lang)
    name = _safe((info.product or L.name or "plano") + "_plano_suaje")
    return Response(data, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{name}.pdf"'})


class JobPlanReq(NestReq):
    spoilage_pct: float = Field(0, ge=0, le=100)
    setup_sheets: int = Field(0, ge=0, le=100000)
    die_cost: float = Field(0, ge=0, le=1e9)
    sheet_price: float = Field(0, ge=0, le=1e9)


@app.post("/api/jobplan")
def job_plan(req: JobPlanReq):
    """Compare every way of grouping the designs on sheets (all together, in groups, one by one)."""
    if len(req.designs) < 2:
        raise HTTPException(400, "Add at least two designs to compare groupings.")
    if len(req.designs) > 4:
        raise HTTPException(400, "Grouping comparison supports up to 4 designs.")
    qty = [max(0, d.quantity) for d in req.designs]
    if not all(qty):
        raise HTTPException(400, "Enter the quantity of every design first.")
    spec = SheetSpec(req.sheet_w, req.sheet_h, req.gripper, req.tail, req.left, req.right, req.bar, req.bar_edge)
    parts, ldesigns, _notes, _gen = _build_parts(req.designs)
    opts = NestOptions(gap=req.gap, sheet_grain=req.sheet_grain, mode=req.mode, effort="quick", center=req.center, resolution=req.resolution, rot_step=req.rot_step)
    letters = [chr(65 + i) for i in range(len(parts))]
    rows = jobplan.arrangements(parts, [d.name for d in ldesigns], letters, spec, opts, qty, req.spoilage_pct, req.setup_sheets, req.die_cost, req.sheet_price)
    return {"rows": rows, "names": [d.name for d in ldesigns], "letters": letters, "qty": qty, "sheet": [req.sheet_w, req.sheet_h]}


# --------------------------------------------------------------------------- stock catalogue
class PlankReq(BaseModel):
    name: str = "Plancha"
    material: str = ""
    thickness: float = 0
    width: float = Field(1220, gt=1, le=20000)
    height: float = Field(2440, gt=1, le=20000)
    price: float = 0
    qty: int = Field(1, ge=0, le=100000)
    notes: str = ""
    blocked: list[list[list[float]]] = []
    grain: Literal["w", "h", "any"] = "any"
    origin: str = ""


@app.get("/api/stock")
def stock_list():
    return stock.list_planks()


@app.post("/api/stock")
def stock_create(req: PlankReq):
    return stock.create(req.model_dump())


@app.put("/api/stock/{pid}")
def stock_update(pid: str, req: PlankReq):
    p = stock.update(pid, req.model_dump())
    if not p:
        raise HTTPException(404, "Plank not found")
    return p


@app.delete("/api/stock/{pid}")
def stock_delete(pid: str):
    if not stock.delete(pid):
        raise HTTPException(404, "Plank not found")
    return {"ok": True}


@app.post("/api/stock/{pid}/photo")
async def stock_photo(pid: str, file: UploadFile = File(...)):
    data = await file.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "File too large (max 40 MB).")
    try:
        p = stock.set_photo(pid, data)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"Could not read the image: {e}")
    if not p:
        raise HTTPException(404, "Plank not found")
    return p


@app.get("/api/stock/{pid}/photo")
def stock_photo_get(pid: str):
    f = stock.photo_path(pid)
    if not f:
        raise HTTPException(404, "No photo")
    return FileResponse(f, media_type="image/jpeg", headers={"Cache-Control": "no-cache"})


class DetectReq(BaseModel):
    sensitivity: float = Field(2.2, ge=0.5, le=8)
    min_area: float = Field(150, ge=1, le=1e6)
    margin: float = Field(6, ge=0, le=100)
    merge: float = Field(12, ge=0, le=200)
    mode: Literal["dark", "both"] = "dark"


@app.post("/api/stock/{pid}/detect")
def stock_detect(pid: str, req: DetectReq):
    p, f = stock.get(pid), stock.photo_path(pid)
    if not p or not f:
        raise HTTPException(404, "Plank or photo not found")
    with open(f, "rb") as fh:
        polys, info = vision.detect_defects(fh.read(), p["width"], p["height"], req.sensitivity, req.min_area, req.margin, req.merge, req.mode)
    return {"polygons": polys, "info": info}


# --------------------------------------------------------------------------- production plan (several sheets, stock, remnants)
class PlanReq(BaseModel):
    designs: list[DesignReq] = Field(min_length=1, max_length=12)
    sheet_w: float = Field(1220, gt=10, le=20000)
    sheet_h: float = Field(2440, gt=10, le=20000)
    margin: float = Field(10, ge=0, le=500)            # edge margin on all sides (material profile)
    gripper: float | None = None                       # press margins (override `margin` when given)
    tail: float | None = None
    left: float | None = None
    right: float | None = None
    bar: float = 0
    bar_edge: Literal["gripper", "tail", "none"] = "tail"
    stock_ids: list[str] = []                          # candidate planks (empty = unlimited generic sheets)
    max_sheets: int = Field(30, ge=1, le=200)
    gap: float = Field(3, ge=0, le=100)
    sheet_grain: Literal["w", "h", "any"] = "any"
    rot_step: Literal[90, 45, 30, 15, 5] = 90
    mode: Literal["auto", "rect", "shape"] = "auto"
    effort: Literal["quick", "fast", "normal"] = "quick"
    blocked: list[list[list[float]]] = []
    blocked_clear: float = Field(0, ge=0, le=200)
    price_per_m2: float = Field(0, ge=0, le=1e6)
    profile: Literal["press", "material"] = "material"


@app.post("/api/plan")
def plan(req: PlanReq):
    import dataclasses

    parts0, ldesigns, notes0, gen = _build_parts(req.designs)
    qty = [max(0, d.quantity) for d in req.designs]
    if not any(qty):
        raise HTTPException(400, "Enter the quantity needed for at least one part.")
    remaining = list(qty)
    cands = []
    for pid in req.stock_ids:
        p = stock.get(pid)
        if p:
            cands.append({"id": pid, "name": p["name"], "w": p["width"], "h": p["height"], "blocked": _blocked_polys(p.get("blocked")),
                          "price": p.get("price", 0), "left": p.get("qty", 1), "grain": p.get("grain", "any")})
    if not req.stock_ids:
        cands = [{"id": None, "name": "", "w": req.sheet_w, "h": req.sheet_h, "blocked": _blocked_polys(req.blocked), "price": 0, "left": 10 ** 6, "grain": req.sheet_grain}]
    elif not cands:
        raise HTTPException(404, "None of the selected planks exists.")
    sheets, used = [], {}
    while any(r > 0 for r in remaining) and len(sheets) < req.max_sheets:
        parts = [dataclasses.replace(p, quantity=r, max_up=r if r > 0 else 1) for p, r in zip(parts0, remaining)]
        live = [i for i, r in enumerate(remaining) if r > 0]
        sub_parts = [parts[i] for i in live]
        sub_ld = [ldesigns[i] for i in live]
        sub_gen = [gen[i] for i in live]
        best = None
        for c in cands:
            if used.get(c["id"], 0) >= c["left"]:
                continue
            g_, t_, l_, r_ = (req.margin if v is None else v for v in (req.gripper, req.tail, req.left, req.right))
            spec = SheetSpec(c["w"], c["h"], g_, t_, l_, r_, req.bar, req.bar_edge)
            ux0, uy0, ux1, uy1 = spec.usable()
            if ux1 - ux0 <= 1 or uy1 - uy0 <= 1:
                continue
            opts = NestOptions(gap=req.gap, sheet_grain=c["grain"] if req.stock_ids else req.sheet_grain, mode=req.mode, effort=req.effort, center=False,
                               rot_step=req.rot_step, blocked=c["blocked"], blocked_clear=req.blocked_clear)
            try:
                res = nest(sub_parts, spec, opts)
            except Exception:  # noqa: BLE001
                continue
            if not res.placements:
                continue
            placed_area = sum(sub_parts[p.design].net_area or sub_parts[p.design].sil.area for p in res.placements)
            free_area = max(1.0, (ux1 - ux0) * (uy1 - uy0) - sum(b.area for b in c["blocked"]))
            score = (placed_area / free_area, placed_area)
            if best is None or score > best[0]:
                best = (score, c, spec, opts, res)
        if best is None:
            break
        _sc, c, spec, opts, _res = best
        used[c["id"]] = used.get(c["id"], 0) + 1
        idx = len(sheets) + 1
        label = f"Sheet {idx}" + (f" · {c['name']}" if c["name"] else "")
        L, _s, resp = _layout(sub_parts, sub_ld, [], sub_gen, spec, opts, req.price_per_m2, req.profile, label, c["blocked"])
        got = [0] * len(sub_parts)
        for pl in L.placements:
            got[pl.design] += 1
        L.letters = [ex.LETTERS[i] for i in live]
        # remap to global design indices so the UI can draw every sheet with the same colours/letters
        for pp in resp["placements"]:
            pp["design"] = live[pp["design"]]
        n_all = len(parts0)
        outl, grv, rows = [""] * n_all, [""] * n_all, []
        local = resp["stats"]["designs"]
        for k, i in enumerate(live):
            outl[i], grv[i] = resp["outlines"][k], resp["grooves"][k]
        for i in range(n_all):
            if i in live:
                row = dict(local[live.index(i)]); row["index"] = i; row["letter"] = ex.LETTERS[i]
            else:
                row = {"index": i, "name": parts0[i].name, "letter": ex.LETTERS[i], "count": 0, "net_area_mm2": round(parts0[i].net_area, 1), "bbox_mm": [0, 0], "quantity": qty[i]}
            rows.append(row)
        resp["outlines"], resp["grooves"], resp["stats"]["designs"] = outl, grv, rows
        for k, i in enumerate(live):
            remaining[i] = max(0, remaining[i] - got[k])
        resp["designs_map"] = live
        resp["stock_id"] = c["id"]
        resp["stock_name"] = c["name"]
        rem = remnants.free_rectangles([p.sil for p in sub_parts], L.placements, c["blocked"], spec, opts.gap)
        resp["remnants"] = rem
        resp["placed"] = got
        resp["cost"] = round(c["price"], 2) if c["price"] else (round(spec.width * spec.height / 1e6 * req.price_per_m2, 2) if req.price_per_m2 else 0)
        sheets.append(resp)
        if not any(got):
            break
    total_cost = round(sum(s["cost"] for s in sheets), 2)
    done = [q - r for q, r in zip(qty, remaining)]
    return {"sheets": sheets, "requested": qty, "placed": done, "remaining": remaining, "names": [p.name for p in parts0], "total_cost": total_cost,
            "complete": not any(remaining), "notes": notes0}


@app.get("/api/layouts/{lid}/remnants")
def layout_remnants(lid: str):
    L = LAYOUTS.get(lid)
    if L is None:
        raise HTTPException(404, "Layout expired")
    return remnants.free_rectangles([d.sil for d in L.designs], L.placements, L.blocked, L.spec, L.opts.gap)


def _safe(name):
    return re.sub(r"[^A-Za-z0-9._-]+", "_", name)[:60] or "layout"


@app.get("/api/layouts/{lid}/camjob")
def layout_camjob(lid: str):
    from .cam import job_from_layout
    L = LAYOUTS.get(lid)
    if L is None: raise HTTPException(404, "Layout not found. Calculate the nesting again.")
    return job_from_layout(L)


@app.post("/api/cam/job")
def cam_job(req: dict):
    """Manufacturer side: process a neutral job (from a NestBox package) with the manufacturer's own machine profile."""
    from .cam import build_job
    try:
        prof = CamProfile(**(req.get("profile") or {}))
        job = req.get("job") or {}
        if not job.get("parts"): raise ValueError("el paquete no trae piezas")
        if sum(len(p.get("cuts", [])) + len(p.get("opens", [])) for p in job["parts"]) > 5000: raise ValueError("demasiados contornos")
        return build_job(job, prof)
    except HTTPException: raise
    except Exception as e: raise HTTPException(400, f"No se pudo procesar el paquete: {e}")


@app.post("/api/layouts/{lid}/cam")
def layout_cam(lid: str, prof: CamProfile):
    """Toolpaths + G-code (GRBL) for the layout with the machine profile given (router or laser), plus verification checks."""
    from .cam import build
    L = LAYOUTS.get(lid)
    if L is None:
        raise HTTPException(404, "Layout not found. Calculate the nesting again.")
    try:
        return build(L, prof)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"No se pudo generar el recorrido: {e}")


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


# --------------------------------------------------------------------------- printability verification
class VerifyReq(BaseModel):
    press: dict = {}
    run: dict = {}
    job: dict = {}


def _vl(lid):
    L = LAYOUTS.get(lid)
    if L is None:
        raise HTTPException(404, "Layout expired. Run the nesting again.")
    return L


@app.post("/api/layouts/{lid}/verify")
def layout_verify(lid: str, req: VerifyReq):
    L = _vl(lid)
    return vfy.build_report(L, {"press": req.press, "run": req.run})


@app.post("/api/layouts/{lid}/probe")
def layout_probe(lid: str):
    return vfy.probe(_vl(lid), 45.0)


@app.post("/api/layouts/{lid}/verify/{fmt}")
def layout_verify_export(lid: str, fmt: Literal["pdf", "csv", "json"], req: VerifyReq):
    import csv, io, json
    L = _vl(lid)
    rep = vfy.build_report(L, {"press": req.press, "run": req.run})
    fn = f"{_safe(req.job.get('name') or L.name)}_verification"
    if fmt == "pdf":
        body, mt = vfy.report_pdf(L, rep, req.job), "application/pdf"
    elif fmt == "json":
        body, mt = json.dumps({"job": req.job, **rep}, indent=2, ensure_ascii=False).encode(), "application/json"
    else:
        b = io.StringIO(); w = csv.writer(b)
        w.writerow(["field", "value"])
        for k, v in (req.job or {}).items():
            w.writerow([f"job_{k}", v])
        w.writerow(["verdict", rep["verdict"]]); w.writerow(["ups_per_sheet", rep["ups"]])
        w.writerow(["sheet_w_mm", rep["sheet"]["w"]]); w.writerow(["sheet_h_mm", rep["sheet"]["h"]]); w.writerow(["sheet_area_m2", rep["sheet"]["area_m2"]])
        w.writerow(["utilisation_sheet_pct", rep["efficiency"]["sheet_utilisation_pct"]]); w.writerow(["utilisation_usable_pct", rep["efficiency"]["usable_utilisation_pct"]])
        w.writerow(["cut_m_per_sheet", rep["die"]["cut_m"]]); w.writerow(["crease_m_per_sheet", rep["die"]["crease_m"]]); w.writerow(["perf_m_per_sheet", rep["die"]["perf_m"]])
        if rep["die"]["extent_mm"]:
            w.writerow(["die_extent_w_mm", rep["die"]["extent_mm"][0]]); w.writerow(["die_extent_h_mm", rep["die"]["extent_mm"][1]])
        for d in rep["per_design"]:
            w.writerow([f"design_{d['letter']}", d["name"]]); w.writerow([f"ups_{d['letter']}", d["ups"]])
            w.writerow([f"net_area_mm2_{d['letter']}", d["net_area_mm2"]])
        for k, v in rep["plan"].items():
            if not isinstance(v, (list, dict)):
                w.writerow([f"plan_{k}", v])
        for c in rep["checks"]:
            w.writerow([f"check_{c['id']}", c["status"]])
        body, mt = b.getvalue().encode("utf-8-sig"), "text/csv"
    return Response(body, media_type=mt, headers={"Content-Disposition": f'attachment; filename="{fn}.{fmt}"'})


# --------------------------------------------------------------------------- box designer / catalogue
class PathReq(BaseModel):
    g: Literal["cut", "crease", "perf", "groove", "bleed"] = "cut"
    closed: bool = False
    pts: list[list[float]] = Field(min_length=2, max_length=5000)


class DimReq(BaseModel):
    a: list[float] = Field(min_length=2, max_length=2)
    b: list[float] = Field(min_length=2, max_length=2)
    # optional "anchor" tags (circleCenter/circleEdge/line) that let a dimension's endpoint stay glued
    # to a circle's edge or a line's perpendicular foot as the geometry moves -- kept loose like a
    # dict, same reasoning as ConstraintReq above, since this is annotation the JS re-derives/re-uses,
    # not load-bearing geometry the backend itself ever interprets.
    aAnchor: dict | None = None
    bAnchor: dict | None = None


class ConstraintReq(BaseModel):
    # a geometric sketch relation (Paralelo/Perpendicular/Tangente/Concéntrico/Igual/Simétrico); "a"
    # and "b" (and, for Simétrico, "axis") are coordinate-keyed entity references of varying shape
    # ({"kind":"line","a":[x,y],"b":[x,y]} / {"kind":"circle","c":[x,y],"r":n} / {"kind":"point","p":[x,y]}),
    # kept loose like a dict rather than a strict submodel for the same reason "pins" is a plain
    # coordinate list -- this is low-risk internal annotation data, not load-bearing geometry.
    type: str = Field(max_length=20)
    a: dict = {}
    b: dict = {}
    axis: dict | None = None


class BoxGenReq(BaseModel):
    template: str
    params: dict = {}
    name: str = ""


class PathsReq(BaseModel):
    name: str = "box"
    paths: list[PathReq] = Field(min_length=1, max_length=3000)


class BoxSaveReq(BaseModel):
    name: str = Field("box", max_length=80)
    template: str = ""          # "" = custom / edited / imported
    params: dict = {}
    paths: list[PathReq] = Field(min_length=1, max_length=3000)
    notes: str = Field("", max_length=500)
    dims: list[DimReq] = Field(default_factory=list, max_length=200)   # manual dimension annotations placed in the editor
    pins: list[list[float]] = Field(default_factory=list, max_length=500)   # [x, y] coords of "fijado" (pinned) nodes/centres
    constraints: list[ConstraintReq] = Field(default_factory=list, max_length=300)   # geometric sketch relations placed in the editor


def _reg(name, paths):
    try:
        d = boxes.paths_to_dieline(name, paths)
    except ValueError as e:
        raise HTTPException(400, str(e))
    DIELINES.put(d.id, d)
    return d


@app.get("/api/box/templates")
def box_templates():
    return boxes.template_info()


@app.post("/api/box/generate")
def box_generate(req: BoxGenReq):
    try:
        params, paths = boxes.generate(req.template, req.params)
    except ValueError as e:
        raise HTTPException(400, str(e))
    d = _reg(req.name or boxes.TEMPLATES[req.template]["en"], paths)
    return {"dieline": _dieline_json(d), "params": params, "paths": paths, "hints": boxes.validate(req.template, params)}


class PdfReq(BaseModel):
    name: str = "box"
    paths: list[PathReq] = Field(min_length=1, max_length=3000)
    dims: str = ""
    board: str = ""
    template: str = ""


@app.post("/api/box/pdf")
def box_pdf(req: PdfReq):
    data = boxes.box_pdf(req.name, [p.model_dump() for p in req.paths], {"dims": req.dims, "board": req.board, "template": req.template})
    return Response(data, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{_safe(req.name)}_dieline.pdf"'})


class SheetOpt(BaseModel):
    w: float = Field(gt=10, le=5000)
    h: float = Field(gt=10, le=5000)
    price: float = Field(0, ge=0, le=1e7)
    label: str = ""


class CompareReq(BaseModel):
    paths: list[PathReq] = Field(min_length=1, max_length=3000)
    sheets: list[SheetOpt] = Field(min_length=1, max_length=8)
    gap: float = Field(3, ge=0, le=100)
    gripper: float = Field(0, ge=0, le=500)
    tail: float = Field(0, ge=0, le=500)
    side: float = Field(0, ge=0, le=500)
    qty: int = Field(1000, ge=1, le=100_000_000)
    grain: Literal["w", "h", "any"] = "any"


@app.post("/api/box/compare")
def box_compare(req: CompareReq):
    """Quick nesting (fast effort) of one box on several sheet sizes -> boxes per sheet, utilisation, sheets and cost per box."""
    import math
    cut = [(np_pts, bool(p.closed)) for p in req.paths if p.g == "cut" for np_pts in [[tuple(q) for q in p.pts]]]
    if not cut:
        raise HTTPException(400, "The design has no cut lines.")
    try:
        sil, _w = build_silhouette(cut)
    except ValueError as e:
        raise HTTPException(400, str(e))
    rows = []
    for sh in req.sheets:
        spec = SheetSpec(sh.w, sh.h, req.gripper, req.tail, req.side, req.side, 0, "none")
        ux0, uy0, ux1, uy1 = spec.usable()
        row = {"label": sh.label or f"{sh.w:g} × {sh.h:g}", "w": sh.w, "h": sh.h, "price": sh.price}
        if ux1 - ux0 <= 1 or uy1 - uy0 <= 1:
            rows.append(dict(row, n=0, util=0, sheets=None, cost_per_box=None, note="margins")); continue
        opts = NestOptions(gap=req.gap, sheet_grain=req.grain, mode="auto", effort="fast", center=True)
        part = Part(sil=sil, name="box", carton_grain="any", quantity=0, max_up=0, net_area=sil.area)
        res = nest([part], spec, opts)
        n = len(res.placements)
        util = n * sil.area / ((ux1 - ux0) * (uy1 - uy0)) * 100 if n else 0
        sheets = math.ceil(req.qty / n) if n else None
        rows.append(dict(row, n=n, util=round(util, 1), sheets=sheets,
                         cost_per_box=round(sh.price / n, 4) if n and sh.price else None,
                         total=round(sheets * sh.price, 2) if sheets and sh.price else None))
    best = max((r for r in rows if r["n"]), key=lambda r: (r["cost_per_box"] is None, -(r["cost_per_box"] or 0), r["util"]) if any(r["cost_per_box"] for r in rows) else (r["util"],), default=None)
    if best is not None and any(r["cost_per_box"] for r in rows):
        best = min((r for r in rows if r["n"] and r["cost_per_box"]), key=lambda r: r["cost_per_box"])
    elif best is not None:
        best = max((r for r in rows if r["n"]), key=lambda r: r["util"])
    for r in rows:
        r["best"] = r is best
    return {"rows": rows, "area": round(sil.area, 1)}


@app.post("/api/box/from_paths")
def box_from_paths(req: PathsReq):
    paths = [p.model_dump() for p in req.paths]
    d = _reg(req.name, paths)
    return {"dieline": _dieline_json(d), "paths": paths}


class BleedReq(PathsReq):
    mm: float = Field(3.0, gt=0, le=20)


@app.post("/api/box/bleed")
def box_bleed(req: BleedReq):
    """Add a bleed outline (cut contour grown by `mm`) to a set of paths, e.g. an uploaded dieline that came without bleed."""
    try:
        paths = boxes.add_bleed([p.model_dump() for p in req.paths], req.mm)
    except ValueError as e:
        raise HTTPException(400, str(e))
    d = _reg(req.name, paths)
    return {"dieline": _dieline_json(d), "paths": paths}


@app.get("/api/dielines/{did}/paths")
def dieline_paths(did: str):
    return boxes.dieline_to_paths(_get_dieline(did))


@app.get("/api/dielines/{did}/export/{fmt}")
def dieline_export(did: str, fmt: Literal["svg", "dxf"]):
    d = _get_dieline(did)
    paths = boxes.dieline_to_paths(d)
    name = re.sub(r"[^\w.-]+", "_", d.name)[:60] or "box"
    if fmt == "svg":
        xs = [p[0] for pa in paths for p in pa["pts"]]; ys = [p[1] for pa in paths for p in pa["pts"]]
        w, h = max(xs), max(ys); body = []
        for role in ("cut", "crease", "perf", "groove", "bleed"):
            col = boxes.ROLE_STYLE[role]
            items = [pa for pa in paths if pa["g"] == role]
            if not items:
                continue
            ds = "".join("M" + " L".join(f"{x:.3f},{h - y:.3f}" for x, y in pa["pts"]) + (" Z" if pa["closed"] else "") for pa in items)
            dash = ' stroke-dasharray="2 1.5"' if col[3] else ""
            body.append(f'<g id="{col[0]}"><path d="{ds}" fill="none" stroke="{col[2]}" stroke-width="0.25"{dash}/></g>')
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w:.2f}mm" height="{h:.2f}mm" viewBox="0 0 {w:.3f} {h:.3f}">' + "".join(body) + "</svg>"
        return Response(svg, media_type="image/svg+xml", headers={"Content-Disposition": f'attachment; filename="{name}.svg"'})
    import ezdxf, io
    doc = ezdxf.new("R2010", setup=True); doc.units = 4; msp = doc.modelspace()
    cols = {"cut": 1, "crease": 5, "perf": 4, "groove": 6, "bleed": 3}
    for role in cols:
        doc.layers.add(boxes.ROLE_STYLE[role][0], color=cols[role])
    for pa in paths:
        msp.add_lwpolyline([tuple(p) for p in pa["pts"]], close=pa["closed"], dxfattribs={"layer": boxes.ROLE_STYLE[pa["g"]][0]})
    buf = io.StringIO(); doc.write(buf)
    return Response(buf.getvalue(), media_type="application/dxf", headers={"Content-Disposition": f'attachment; filename="{name}.dxf"'})


@app.post("/api/boxes/seed")
def boxes_seed():
    return {"added": boxes.seed_starter()}


APP_VERSION = "0.10.57"


class ClientLogReq(BaseModel):
    message: str = Field("", max_length=4000)
    stack: str = Field("", max_length=8000)
    url: str = Field("", max_length=500)
    ua: str = Field("", max_length=300)


@app.post("/api/_debug/jslog")
def client_log(req: ClientLogReq):
    """NestBox Lite hides the console/devtools on purpose (protección), so when something breaks
    there the browser-side error would otherwise be invisible. lite.js reports window.onerror and
    unhandledrejection here; we just append it next to the data folder so it shows up in support logs."""
    try:
        os.makedirs(boxes.DATA, exist_ok=True)
        with open(os.path.join(boxes.DATA, "client_errors.log"), "a", encoding="utf-8") as f:
            f.write(f"{datetime.datetime.now().isoformat(timespec='seconds')} {req.url} | {req.ua}\n{req.message}\n{req.stack}\n\n")
    except OSError:
        pass
    return {"ok": True}


@app.get("/api/health")
def health():
    """Quick self-check: can the server read and write its data folder?"""
    import tempfile
    out = {"version": APP_VERSION, "app_dir": os.path.dirname(os.path.abspath(__file__)), "data_dir": boxes.DATA, "python": sys.version.split()[0]}
    try:
        os.makedirs(boxes.DATA, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=boxes.DATA); os.close(fd); os.remove(tmp)
        out["writable"] = True
    except OSError as e:
        out["writable"] = False; out["error"] = str(e)
    out["ephemeral"] = bool(getattr(boxes, "EPHEMERAL", False))
    if out["ephemeral"]:
        out["warning"] = "The install folder is read-only, so the catalogue and caches live in a temporary folder and can disappear on restart. Use a host with a persistent disk (NESTBOX_DATA) or run it locally."
    out["boxes"] = len(boxes.list_boxes())
    return out


@app.get("/api/boxes")
def boxes_list():
    return boxes.list_boxes()


@app.post("/api/boxes")
def boxes_create(req: BoxSaveReq):
    return {k: v for k, v in boxes.save_box(req.model_dump()).items() if k != "paths"}


@app.put("/api/boxes/{bid}")
def boxes_update(bid: str, req: BoxSaveReq):
    r = boxes.save_box(req.model_dump(), bid)
    if not r:
        raise HTTPException(404, "Box not found")
    return {k: v for k, v in r.items() if k != "paths"}


@app.delete("/api/boxes/{bid}")
def boxes_delete(bid: str):
    if not boxes.delete_box(bid):
        raise HTTPException(404, "Box not found")
    return {"ok": True}


@app.get("/api/boxes/{bid}/thumb")
def boxes_thumb(bid: str):
    b = boxes.get_box(bid)
    if not b:
        raise HTTPException(404, "Box not found")
    return Response(boxes.thumb_svg(b["paths"]), media_type="image/svg+xml", headers={"Cache-Control": "no-cache"})


@app.post("/api/boxes/{bid}/use")
def boxes_use(bid: str):
    b = boxes.get_box(bid)
    if not b:
        raise HTTPException(404, "Box not found")
    d = _reg(b["name"], b["paths"])
    return {"dieline": _dieline_json(d), "paths": b["paths"], "template": b.get("template", ""), "params": b.get("params", {}), "box_id": bid, "dims": b.get("dims", []), "pins": b.get("pins", []), "constraints": b.get("constraints", [])}


@app.exception_handler(Exception)
async def unhandled(request, exc):
    """Return the real cause as JSON (the UI shows it) and keep the traceback in the server console."""
    import logging
    logging.getLogger("uvicorn.error").exception("Unhandled error on %s", request.url.path)
    return JSONResponse(status_code=500, content={"detail": f"{type(exc).__name__}: {exc} ({request.url.path})"})


@app.get("/")
def index():
    return FileResponse(os.path.join(STATIC, "index.html"))


_SKETCH2 = os.path.join(os.path.dirname(STATIC), "sketch2")


@app.get("/sketch2")
def sketch2_index():
    # Prototype of the new, constraint-based 2D sketcher (replacing static/studio.js). Not
    # linked from the main app yet -- reachable only by typing /sketch2, so it doesn't disturb
    # the current production editor while it's being built and tried out.
    return FileResponse(os.path.join(_SKETCH2, "prototype.html"))


app.mount("/static", StaticFiles(directory=STATIC), name="static")
app.mount("/sketch2static", StaticFiles(directory=_SKETCH2), name="sketch2static")

if NESTBOX_LITE:
    # engineering's "lite" build: nesting (upload/edit/bleed/dims/multi-box pack) and PDF/DXF export only.
    # CNC, die-plan/ficha, defect verification, stock/remnants and job planning stay out — those routes are removed
    # entirely (not just hidden in the UI), so they can't be reached even by calling the API directly.
    _LITE_DENY = {
        "/api/layouts/{lid}/plan", "/api/jobplan", "/api/stock", "/api/stock/{pid}/photo", "/api/stock/{pid}/detect",
        "/api/plan", "/api/layouts/{lid}/remnants", "/api/layouts/{lid}/camjob", "/api/cam/job",
        "/api/layouts/{lid}/cam", "/api/layouts/{lid}/verify", "/api/layouts/{lid}/probe",
        "/api/layouts/{lid}/verify/{fmt}", "/api/layouts/{lid}/remnant",
    }
    app.router.routes = [r for r in app.router.routes if getattr(r, "path", None) not in _LITE_DENY]


@app.middleware("http")
async def _no_stale_assets(request, call_next):
    """The UI files change often: make browsers revalidate them (cheap 304) so a `git pull` shows up without a hard refresh.
    Third-party libraries under /static/vendor never change: cache them for a day."""
    resp = await call_next(request)
    if request.url.path.startswith("/static/vendor/"):
        resp.headers["Cache-Control"] = "public, max-age=86400"
    elif request.url.path.startswith("/static/") or request.url.path == "/":
        resp.headers["Cache-Control"] = "no-cache"
    return resp


class RemnantReq(BaseModel):
    x: float
    y: float
    w: float = Field(gt=1)
    h: float = Field(gt=1)
    name: str = "Sobrante"
    from_id: str | None = None


@app.post("/api/layouts/{lid}/remnant")
def save_remnant(lid: str, req: RemnantReq):
    """Store a free rectangle of a layout as a new plank (defects inside it are carried over)."""
    from shapely import affinity
    from shapely.geometry import box

    L = LAYOUTS.get(lid)
    if L is None:
        raise HTTPException(404, "Layout expired")
    r = box(req.x, req.y, req.x + req.w, req.y + req.h)
    blocked = []
    for b in L.blocked:
        g = b.intersection(r)
        for x in (g.geoms if hasattr(g, "geoms") else [g]):
            if x.geom_type == "Polygon" and x.area > 1:
                x = affinity.translate(x, -req.x, -req.y)
                blocked.append([[round(a, 1), round(b_, 1)] for a, b_ in list(x.exterior.coords)[:-1]])
    base = stock.get(req.from_id) if req.from_id else None
    d = {"name": req.name, "width": round(req.w, 1), "height": round(req.h, 1), "blocked": blocked, "qty": 1, "origin": "remnant"}
    if base:
        d.update(material=base.get("material", ""), thickness=base.get("thickness", 0), grain=base.get("grain", "any"),
                 price=round(base.get("price", 0) * (req.w * req.h) / max(1.0, base["width"] * base["height"]), 2))
    return stock.create(d)


@app.get("/api/layouts/zip")
def layouts_zip(ids: str, fmt: Literal["pdf", "dxf", "svg", "csv"] = "pdf"):
    import io
    import zipfile

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for n, lid in enumerate(ids.split(",")[:200], 1):
            L = LAYOUTS.get(lid)
            if L is None:
                continue
            fn = {"pdf": ex.export_pdf, "dxf": ex.export_dxf, "svg": ex.export_svg, "csv": ex.export_csv}[fmt]
            z.writestr(f"sheet_{n:02d}.{fmt}", fn(L))
    return Response(buf.getvalue(), media_type="application/zip", headers={"Content-Disposition": 'attachment; filename="sheets_' + fmt + '.zip"'})
