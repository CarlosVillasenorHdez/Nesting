"""Parametric box dielines (v0.5) + persistent box catalogue.

Every generator returns a "net": shapely polygons (panels / flaps) + crease segments. The outer contour is the union of the
polygons (cut), the creases are explicit segments. Coordinates mm, y-up. A net is converted to a normal Dieline so that
nesting, 3D folding and exports work exactly as for uploaded files.

Geometry notes (honest limits): proportions follow common industry practice (dust flaps ~45 % of the width, tongue
15 mm, 1 mm clearances); board thickness `t` adds to lid depth and tray clearances only. Always check a new structure
against your die maker's standard before cutting steel.
"""
from __future__ import annotations

import json
import os
import threading
import time
import uuid

import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union

from .geometry import DPath, Dieline, Group

ROLE_STYLE = {
    "cut": ("CUT", "Cut", "#e60000", False),
    "crease": ("CREASE", "Crease", "#0057ff", True),
    "perf": ("PERF", "Perforation", "#00a0a0", True),
    "groove": ("GROOVE", "Glue groove", "#9333ea", False),
    "bleed": ("BLEED", "Bleed", "#2f9e44", False),
}


class Net:
    def __init__(self):
        self.polys: list[Polygon] = []
        self.creases: list[tuple] = []

    def poly(self, pts):
        self.polys.append(Polygon([(round(x, 4), round(y, 4)) for x, y in pts]))

    def rect(self, x0, y0, x1, y1):
        self.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

    def crease(self, a, b):
        self.creases.append(((round(a[0], 4), round(a[1], 4)), (round(b[0], 4), round(b[1], 4))))

    def paths(self):
        u = unary_union([p.buffer(0) for p in self.polys]).buffer(0)
        geoms = list(u.geoms) if hasattr(u, "geoms") else [u]
        out = []
        for g in geoms:
            out.append({"g": "cut", "closed": True, "pts": [[round(x, 3), round(y, 3)] for x, y in list(g.exterior.coords)[:-1]]})
            for r in g.interiors:
                out.append({"g": "cut", "closed": True, "pts": [[round(x, 3), round(y, 3)] for x, y in list(r.coords)[:-1]]})
        for a, b in self.creases:
            out.append({"g": "crease", "closed": False, "pts": [list(a), list(b)]})
        return out


# --------------------------------------------------------------------------- templates
def _body(n: Net, L, W, H, glue):
    """Four panels L,W,L,W of height H plus the glue flap. Returns the x edges."""
    a0 = glue; a1 = a0 + L; b1 = a1 + W; c1 = b1 + L; d1 = c1 + W
    for x0, x1 in ((a0, a1), (a1, b1), (b1, c1), (c1, d1)):
        n.rect(x0, 0, x1, H)
    gc = min(10.0, H / 6.0)
    if glue > 0:
        n.poly([(a0, 0), (a0, H), (0, H - gc), (0, gc)])
        n.crease((a0, 0), (a0, H))
    for x in (a1, b1, c1):
        n.crease((x, 0), (x, H))
    return a0, a1, b1, c1, d1


def _tuck_closure(n, x_lid0, x_lid1, dust_ranges, y, d, W, t, tuck, clr, dust):
    """Closure at y (d = +1 top, -1 bottom): lid with tongue over [x_lid0,x_lid1] and dust flaps."""
    lid = W + t
    y2 = y + d * lid
    n.rect(x_lid0, min(y, y2), x_lid1, max(y, y2))
    n.crease((x_lid0, y), (x_lid1, y))
    r = min(6.0, tuck * 0.5)
    ya, yb = y2, y2 + d * tuck
    n.poly([(x_lid0 + 2, ya), (x_lid1 - 2, ya), (x_lid1 - 2 - r, yb), (x_lid0 + 2 + r, yb)])
    n.crease((x_lid0 + 2, ya), (x_lid1 - 2, ya))
    ch = min(8.0, dust * 0.4)
    for xa, xb in dust_ranges:
        n.poly([(xa + clr, y), (xb - clr, y), (xb - clr - ch, y + d * dust), (xa + clr + ch, y + d * dust)])
        n.crease((xa + clr, y), (xb - clr, y))


def tuck_end(p):
    L, W, H, t = p["L"], p["W"], p["H"], p["t"]
    n = Net(); a0, a1, b1, c1, d1 = _body(n, L, W, H, p["glue"])
    dust = max(8.0, min(W * 0.45, W - 4))
    dr = [(a1, b1), (c1, d1)]
    _tuck_closure(n, b1, c1, dr, H, 1, W, t, p["tuck"], 1.0, dust)
    lid = (a0, a1) if p.get("reverse") else (b1, c1)
    _tuck_closure(n, lid[0], lid[1], dr, 0, -1, W, t, p["tuck"], 1.0, dust)
    return n


def sleeve(p):
    n = Net(); _body(n, p["L"], p["W"], p["H"], p["glue"]); return n


def auto_bottom(p):
    """Tuck top + crash-lock (1-2-3) bottom. Simplified lock geometry: verify with your die maker."""
    L, W, H, t = p["L"], p["W"], p["H"], p["t"]
    n = Net(); a0, a1, b1, c1, d1 = _body(n, L, W, H, p["glue"])
    dust = max(8.0, min(W * 0.45, W - 4))
    _tuck_closure(n, b1, c1, [(a1, b1), (c1, d1)], H, 1, W, t, p["tuck"], 1.0, dust)
    ch = min(10.0, W * 0.25); D = W - t - 0.5
    for (x0, x1, tab) in ((a0, a1, False), (b1, c1, True)):
        pts = [(x0, 0), (x1, 0), (x1, -D + ch), (x1 - ch, -D), (x0 + ch, -D), (x0, -D + ch)]
        n.poly(pts); n.crease((x0, 0), (x1, 0))
        n.crease((x0, 0), (x0 + D / 2, -D / 2)); n.crease((x1, 0), (x1 - D / 2, -D / 2))
        n.crease((x0, -D / 2), (x1, -D / 2))
        if tab:
            cx = (x0 + x1) / 2; tw = max(4.0, min(L * 0.2, (L - W) / 2 - 2)); td = max(6.0, D * 0.2)
            n.poly([(cx - tw, -D), (cx + tw, -D), (cx + tw - 4, -D - td), (cx - tw + 4, -D - td)])
            n.crease((cx - tw, -D), (cx + tw, -D))
    for xa, xb in ((a1, b1), (c1, d1)):
        c = 1.0; cc = min(6.0, W * 0.1)
        n.poly([(xa + c, 0), (xb - c, 0), (xb - c - cc, -W / 2), (xa + c + cc, -W / 2)])
        n.crease((xa + c, 0), (xb - c, 0))
    return n


def tray(p):
    L, W, H = p["L"], p["W"], p["H"]; c = 1.0
    n = Net(); n.rect(0, 0, L, W)
    n.rect(0, -H, L, 0); n.rect(0, W, L, W + H); n.rect(-H, 0, 0, W); n.rect(L, 0, L + H, W)
    for a, b in (((0, 0), (L, 0)), ((0, W), (L, W)), ((0, 0), (0, W)), ((L, 0), (L, W))):
        n.crease(a, b)
    ch = min(6.0, H * 0.3)
    for sx_ in (1, -1):
        for sy_ in (1, -1):
            xs = L if sx_ > 0 else 0
            ys = W if sy_ > 0 else 0
            # tab on the side wall (x-wall) edge at y = ys, extending away from the base
            xa, xb = xs + sx_ * c, xs + sx_ * H
            pts = [(xa, ys), (xb, ys), (xb, ys + sy_ * (H - ch)), (xb - sx_ * ch, ys + sy_ * H), (xa, ys + sy_ * H)]
            n.poly(pts); n.crease((xa, ys), (xb, ys))
    return n


def tray_lid(p):
    k = p["t"] + p.get("fit", 0.5)
    q = dict(p); q["L"] = p["L"] + 2 * k; q["W"] = p["W"] + 2 * k
    return tray(q)


def _P(k, en, es, d, mn, mx, st=1.0, kind="number"):
    return {"k": k, "en": en, "es": es, "default": d, "min": mn, "max": mx, "step": st, "kind": kind}


COMMON = [_P("L", "Length (L)", "Largo (L)", 80, 10, 1500), _P("W", "Width (W)", "Ancho (W)", 50, 10, 1500), _P("H", "Height (H)", "Alto (H)", 120, 5, 1500),
          _P("t", "Board thickness", "Espesor del cartón", 0.5, 0.1, 6, 0.1)]
TEMPLATES = {
    "tuck_end": {"en": "Tuck end (straight / reverse)", "es": "Plegadiza tuck-end (recta / invertida)", "fn": tuck_end, "family": "folding",
                 "params": COMMON + [_P("glue", "Glue flap", "Pestaña de pegado", 15, 0, 60), _P("tuck", "Tuck tongue depth", "Profundidad de lengüeta", 15, 6, 50),
                                     _P("reverse", "Reverse tuck (bottom on the opposite panel)", "Invertida (fondo en el panel opuesto)", 0, 0, 1, 1, "bool")]},
    "auto_bottom": {"en": "Auto-lock bottom (1-2-3, simplified)", "es": "Fondo automático (1-2-3, simplificado)", "fn": auto_bottom, "family": "folding",
                    "params": COMMON + [_P("glue", "Glue flap", "Pestaña de pegado", 15, 0, 60), _P("tuck", "Tuck tongue depth", "Profundidad de lengüeta", 15, 6, 50)]},
    "sleeve": {"en": "Sleeve (open both ends)", "es": "Funda (abierta por ambos lados)", "fn": sleeve, "family": "sleeve",
               "params": COMMON + [_P("glue", "Glue flap", "Pestaña de pegado", 15, 0, 60)]},
    "tray": {"en": "Tray with glued corner tabs", "es": "Bandeja con pestañas de esquina", "fn": tray, "family": "tray",
             "params": COMMON},
    "tray_lid": {"en": "Lid for a tray (telescoping)", "es": "Tapa para bandeja (telescópica)", "fn": tray_lid, "family": "tray",
                 "params": COMMON + [_P("fit", "Fit clearance per side", "Holgura por lado", 0.5, 0, 5, 0.1)]},
}


def template_info():
    return [{"key": k, "en": v["en"], "es": v["es"], "family": v["family"], "params": v["params"]} for k, v in TEMPLATES.items()]


def clean_params(key, raw):
    if key not in TEMPLATES:
        raise ValueError("Unknown template")
    out = {}
    for pr in TEMPLATES[key]["params"]:
        v = raw.get(pr["k"], pr["default"])
        try:
            v = float(v)
        except (TypeError, ValueError):
            v = pr["default"]
        out[pr["k"]] = min(pr["max"], max(pr["min"], v))
        if pr["kind"] == "bool":
            out[pr["k"]] = 1 if v else 0
    if out.get("H", 1) and key in ("tuck_end", "auto_bottom", "sleeve") and out["W"] < 12:
        out["W"] = 12
    return out


def generate(key, raw):
    p = clean_params(key, raw)
    return p, TEMPLATES[key]["fn"](p).paths()


# --------------------------------------------------------------------------- paths <-> Dieline
def paths_to_dieline(name, paths, source="design"):
    groups, dp = {}, []
    for pa in paths:
        role = pa.get("g", "cut")
        if role not in ROLE_STYLE:
            role = "cut"
        pts = np.array(pa["pts"], dtype=float)
        if len(pts) < 2 or not np.all(np.isfinite(pts)):
            continue
        key, label, color, dashed = ROLE_STYLE[role]
        if key not in groups:
            groups[key] = Group(key=key, label=label, color=color, dashed=dashed, role=role, locked=True, kind="outline" if role == "cut" else "interior")
        g = groups[key]
        closed = bool(pa.get("closed"))
        ll = float(np.sum(np.hypot(*np.diff(np.vstack([pts, pts[:1]]) if closed else pts, axis=0).T)))
        g.count += 1; g.length += ll
        dp.append(DPath(pts=pts, closed=closed, group=key))
    if not dp:
        raise ValueError("The design has no lines.")
    return Dieline(id=uuid.uuid4().hex[:12], name=name or "box", source=source, paths=dp, groups=groups, unit_mm=1.0, unit_guess="mm")


def dieline_to_paths(d):
    """Dieline (any source) -> editable paths in mm, shifted so the bbox starts at (0,0). Role by group role."""
    out = []
    for pts, closed, k in d.mm_paths():
        role = d.groups[k].role
        if role == "ignore":
            continue
        out.append({"g": role if role in ROLE_STYLE else "cut", "closed": bool(closed), "pts": [[round(float(x), 3), round(float(y), 3)] for x, y in pts]})
    return out


# --------------------------------------------------------------------------- catalogue
DATA = os.environ.get("NESTBOX_DATA") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
FILE = os.path.join(DATA, "boxes.json")
_lock = threading.Lock()


def _load():
    try:
        with open(FILE, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {"boxes": []}


def _save(db):
    os.makedirs(DATA, exist_ok=True)
    tmp = FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False)
    os.replace(tmp, FILE)


def list_boxes(full=False):
    with _lock:
        b = _load()["boxes"]
    return b if full else [{k: v for k, v in x.items() if k != "paths"} for x in b]


def get_box(bid):
    with _lock:
        return next((x for x in _load()["boxes"] if x["id"] == bid), None)


def save_box(rec, bid=None):
    xs = [q[0] for pa in rec.get("paths", []) for q in pa["pts"]]; ys = [q[1] for pa in rec.get("paths", []) for q in pa["pts"]]
    if xs:
        rec["size"] = [round(max(xs) - min(xs), 1), round(max(ys) - min(ys), 1)]
    with _lock:
        db = _load()
        if bid:
            cur = next((x for x in db["boxes"] if x["id"] == bid), None)
            if cur is None:
                return None
            cur.update(rec); cur["updated"] = time.time(); out = cur
        else:
            out = dict(rec, id=uuid.uuid4().hex[:10], created=time.time(), updated=time.time()); db["boxes"].append(out)
        _save(db)
        return out


def delete_box(bid):
    with _lock:
        db = _load(); n = len(db["boxes"]); db["boxes"] = [x for x in db["boxes"] if x["id"] != bid]; _save(db)
        return len(db["boxes"]) < n


def thumb_svg(paths, size=120):
    xs = [p[0] for pa in paths for p in pa["pts"]]; ys = [p[1] for pa in paths for p in pa["pts"]]
    if not xs:
        return ""
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); w, h = max(x1 - x0, 1), max(y1 - y0, 1); s = size / max(w, h)
    parts = []
    for pa in paths:
        d = "M" + " L".join(f"{(x - x0) * s:.1f},{(y1 - y) * s:.1f}" for x, y in pa["pts"]) + (" Z" if pa["closed"] else "")
        col = ROLE_STYLE.get(pa["g"], ROLE_STYLE["cut"])
        parts.append(f'<path d="{d}" fill="none" stroke="{col[2]}" stroke-width="1.2"{" stroke-dasharray=\"4 3\"" if col[3] else ""}/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 {w * s + 8:.1f} {h * s + 8:.1f}">' + "".join(parts) + "</svg>"
