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
def _cr(p):
    return p["t"] if p.get("creep") else 0.0


def _body(n: Net, L, W, H, glue, cr=0.0):
    """Four panels L,W,L,W of height H plus the glue flap. Returns the x edges.
    cr = simple creep compensation: each panel after the first folds around the board and gets `cr` extra width."""
    a0 = glue; a1 = a0 + L; b1 = a1 + W + cr; c1 = b1 + L + cr; d1 = c1 + W + cr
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
    n = Net(); a0, a1, b1, c1, d1 = _body(n, L, W, H, p["glue"], _cr(p))
    dust = max(8.0, min(W * 0.45, W - 4))
    dr = [(a1, b1), (c1, d1)]
    _tuck_closure(n, b1, c1, dr, H, 1, W, t, p["tuck"], 1.0, dust)
    lid = (a0, a1) if p.get("reverse") else (b1, c1)
    _tuck_closure(n, lid[0], lid[1], dr, 0, -1, W, t, p["tuck"], 1.0, dust)
    return n


def sleeve(p):
    n = Net(); _body(n, p["L"], p["W"], p["H"], p["glue"], _cr(p)); return n


def auto_bottom(p):
    """Tuck top + crash-lock (1-2-3) bottom. Simplified lock geometry: verify with your die maker."""
    L, W, H, t = p["L"], p["W"], p["H"], p["t"]
    n = Net(); a0, a1, b1, c1, d1 = _body(n, L, W, H, p["glue"], _cr(p))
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
          _P("t", "Board thickness", "Espesor del cartón", 0.457, 0.1, 6, 0.01)]
CREEP = _P("creep", "Thickness compensation (creep): +t on each wrap panel", "Compensación por espesor (creep): +t en cada panel envolvente", 0, 0, 1, 1, "bool")
TEMPLATES = {
    "tuck_end": {"en": "Tuck end (straight / reverse)", "es": "Plegadiza tuck-end (recta / invertida)", "fn": tuck_end, "family": "folding",
                 "params": COMMON + [_P("glue", "Glue flap", "Pestaña de pegado", 15, 0, 60), _P("tuck", "Tuck tongue depth", "Profundidad de lengüeta", 15, 6, 50),
                                     _P("reverse", "Reverse tuck (bottom on the opposite panel)", "Invertida (fondo en el panel opuesto)", 0, 0, 1, 1, "bool"), CREEP]},
    "auto_bottom": {"en": "Auto-lock bottom (1-2-3, simplified)", "es": "Fondo automático (1-2-3, simplificado)", "fn": auto_bottom, "family": "folding",
                    "params": COMMON + [_P("glue", "Glue flap", "Pestaña de pegado", 15, 0, 60), _P("tuck", "Tuck tongue depth", "Profundidad de lengüeta", 15, 6, 50), CREEP]},
    "sleeve": {"en": "Sleeve (open both ends)", "es": "Funda (abierta por ambos lados)", "fn": sleeve, "family": "sleeve",
               "params": COMMON + [_P("glue", "Glue flap", "Pestaña de pegado", 15, 0, 60), CREEP]},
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


def validate(key, p):
    """Manufacturability hints as {en, es} messages (heuristics, not a die-maker's approval)."""
    w = []
    def add(en, es):
        w.append({"en": en, "es": es})
    L, W, H, t = p["L"], p["W"], p["H"], p["t"]
    fam = TEMPLATES[key]["family"]
    if fam != "tray" and 0 < p.get("glue", 15) < 10:
        add("Glue flap under 10 mm: weak bond, aim for 12–20 mm.", "Pestaña de pegado menor a 10 mm: unión débil, usa 12–20 mm.")
    if key in ("tuck_end", "auto_bottom"):
        if p["tuck"] > W * 0.9:
            add("Tuck tongue is almost as deep as the box is wide: it will not seat, reduce it.", "La lengüeta es casi tan larga como el ancho: no encajará, redúcela.")
        if W < 20:
            add("Width under 20 mm: the dust flaps become very small.", "Ancho menor a 20 mm: las solapas laterales quedan muy pequeñas.")
        if H < 15:
            add("Very low box (H < 15 mm): the closure may not hold.", "Caja muy baja (H < 15 mm): el cierre puede no sostener.")
    if key == "auto_bottom":
        if L < W * 1.25:
            add("Auto-lock needs L noticeably larger than W (≥ 1.25×W) for the lock tab to fit.", "El fondo automático necesita L claramente mayor que W (≥ 1.25×W) para que quepa la pestaña.")
        if H < W:
            add("Auto-lock bottoms usually need H ≥ W to lock reliably.", "Los fondos automáticos suelen necesitar H ≥ W para trabar bien.")
    if fam == "tray" and H > min(L, W) / 2:
        add("Walls taller than half the base: the corner tabs will be hard to glue.", "Paredes más altas que la mitad de la base: las pestañas de esquina serán difíciles de pegar.")
    if fam != "tray" and t > 1.2:
        add("Board thicker than 1.2 mm (≈ 47 pt): use scoring tools and test the crease depth.", "Cartón mayor a 1.2 mm (≈ 47 pt): usa matriz de hendido adecuada y prueba la profundidad.")
    if t < 0.2:
        add("Board under 0.2 mm (≈ 8 pt): too thin for a self-supporting carton.", "Cartón menor a 0.2 mm (≈ 8 pt): muy delgado para una caja autoportante.")
    return w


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


def add_bleed(paths, mm):
    """Add (or replace) a bleed outline: the outer cut contour grown by `mm` (mitre joins). Everything is shifted so the bbox starts at (0,0)."""
    from .geometry import build_silhouette
    if not 0 < mm <= 20:
        raise ValueError("Bleed must be between 0 and 20 mm.")
    keep = [pa for pa in paths if pa.get("g") != "bleed"]
    cuts = [(np.array(pa["pts"], dtype=float), bool(pa.get("closed"))) for pa in keep if pa.get("g") == "cut" and len(pa["pts"]) >= 2]
    sil, _w = build_silhouette(cuts)
    g = sil.buffer(mm, join_style=2, mitre_limit=3.0)
    if g.geom_type == "MultiPolygon":
        g = max(g.geoms, key=lambda q: q.area)
    ring = [[float(x), float(y)] for x, y in list(g.exterior.coords)[:-1]]
    allp = [pt for pa in keep for pt in pa["pts"]] + ring
    ox = min(p[0] for p in allp); oy = min(p[1] for p in allp)
    sh = lambda pts: [[round(x - ox, 3), round(y - oy, 3)] for x, y in pts]
    out = [{"g": pa.get("g", "cut"), "closed": bool(pa.get("closed")), "pts": sh(pa["pts"])} for pa in keep]
    out.append({"g": "bleed", "closed": True, "pts": sh(ring)})
    return out


# --------------------------------------------------------------------------- catalogue
def _pick_data():
    """Data folder: NESTBOX_DATA, else <repo>/data. On read-only hosts (serverless, containers) fall back to a temp folder,
    seeding it with the repo catalogue; such a folder is NOT durable between restarts (see /api/health -> ephemeral)."""
    import shutil
    import tempfile
    want = os.environ.get("NESTBOX_DATA") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
    try:
        os.makedirs(want, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=want); os.close(fd); os.remove(tmp)
        return want, False
    except OSError:
        alt = os.path.join(tempfile.gettempdir(), "nestbox-data")
        os.makedirs(alt, exist_ok=True)
        try:
            src, dst = os.path.join(want, "boxes.json"), os.path.join(alt, "boxes.json")
            if os.path.exists(src) and not os.path.exists(dst):
                shutil.copy(src, dst)
        except OSError:
            pass
        return alt, True


DATA, EPHEMERAL = _pick_data()
FILE = os.path.join(DATA, "boxes.json")
_lock = threading.Lock()


def _load():
    """Tolerant read: a missing, empty, truncated or oddly-shaped file yields an empty catalogue instead of an error."""
    try:
        with open(FILE, encoding="utf-8") as f:
            db = json.load(f)
    except (OSError, ValueError):
        return {"boxes": []}
    xs = db.get("boxes") if isinstance(db, dict) else db if isinstance(db, list) else None
    return {"boxes": [x for x in (xs or []) if isinstance(x, dict) and x.get("id") and isinstance(x.get("paths"), list)]}


def _save(db):
    """Write via a temp file and replace it. On Windows the replace can fail while an antivirus or a sync client
    (OneDrive, Dropbox) holds the file, so it is retried and finally written in place."""
    os.makedirs(DATA, exist_ok=True)
    tmp = FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False)
    for i in range(6):
        try:
            os.replace(tmp, FILE)
            return
        except OSError:
            time.sleep(0.15 * (i + 1))
    with open(FILE, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False)
    try:
        os.remove(tmp)
    except OSError:
        pass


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
        dash = ' stroke-dasharray="4 3"' if col[3] else ""
        parts.append(f'<path d="{d}" fill="none" stroke="{col[2]}" stroke-width="1.2"{dash}/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 {w * s + 8:.1f} {h * s + 8:.1f}">' + "".join(parts) + "</svg>"


# --------------------------------------------------------------------------- shop PDF (dieline with legend and title block)
def box_pdf(name, paths, meta):
    """One page, 1:1 scale when it fits (else scaled and said so): lines by role, overall dimensions, legend, title block."""
    import io
    import datetime
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    xs = [q[0] for pa in paths for q in pa["pts"]]; ys = [q[1] for pa in paths for q in pa["pts"]]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); w, h = x1 - x0, y1 - y0
    PW, PH = max(297.0, w + 70), max(210.0, h + 90)
    if PW < PH * 1.2 and PW < 420:
        PW = max(PW, 297.0)
    buf = io.BytesIO(); c = canvas.Canvas(buf, pagesize=(PW * mm, PH * mm)); c.setTitle(name or "box")
    # drawing area: leave 22 mm bottom for the title block, 14 mm top margin
    ax, ay, aw, ah = 25.0, 48.0, PW - 50.0, PH - 48.0 - 22.0
    sc = min(1.0, aw / w, ah / h); ox = ax + (aw - w * sc) / 2; oy = ay + (ah - h * sc) / 2
    X = lambda x: (ox + (x - x0) * sc) * mm
    Y = lambda y: (oy + (y - y0) * sc) * mm
    for role in ("cut", "crease", "perf", "groove", "bleed"):
        col = ROLE_STYLE[role]; hx = col[2].lstrip("#"); c.setStrokeColorRGB(*(int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4)))
        c.setLineWidth(0.5 if role == "cut" else 0.35); c.setDash(*( (2, 1.5) if col[3] else (1, 0)) if False else ((2, 1.5) if col[3] else ()))
        for pa in paths:
            if pa.get("g", "cut") != role:
                continue
            pts = pa["pts"]; pth = c.beginPath(); pth.moveTo(X(pts[0][0]), Y(pts[0][1]))
            for q in pts[1:]:
                pth.lineTo(X(q[0]), Y(q[1]))
            if pa.get("closed"):
                pth.close()
            c.drawPath(pth, stroke=1, fill=0)
    c.setDash(); c.setStrokeColorRGB(.25, .25, .25); c.setFillColorRGB(.25, .25, .25); c.setLineWidth(0.25); c.setFont("Helvetica", 7)
    # overall dimensions
    yy = Y(y0) - 7 * mm; c.line(X(x0), yy, X(x1), yy); c.line(X(x0), yy - 1.5 * mm, X(x0), yy + 1.5 * mm); c.line(X(x1), yy - 1.5 * mm, X(x1), yy + 1.5 * mm)
    c.drawCentredString((X(x0) + X(x1)) / 2, yy + 1.8 * mm, f"{w:.1f} mm")
    xx = X(x1) + 7 * mm; c.line(xx, Y(y0), xx, Y(y1)); c.line(xx - 1.5 * mm, Y(y0), xx + 1.5 * mm, Y(y0)); c.line(xx - 1.5 * mm, Y(y1), xx + 1.5 * mm, Y(y1))
    c.saveState(); c.translate(xx + 3 * mm, (Y(y0) + Y(y1)) / 2); c.rotate(90); c.drawCentredString(0, 0, f"{h:.1f} mm"); c.restoreState()
    # panel / flap dimension chains (automatic): vertical creases -> widths across the top, horizontal creases / straight perforations -> heights on the left
    def _axis(role, vertical, minfrac):
        vals = []
        for pa in paths:
            if pa.get("g") != role or pa.get("closed"):
                continue
            q = pa["pts"]
            for a, b in zip(q[:-1], q[1:]):
                if vertical and abs(a[0] - b[0]) < 0.01 and abs(a[1] - b[1]) >= minfrac * h:
                    vals.append(round(a[0], 2))
                if not vertical and abs(a[1] - b[1]) < 0.01 and abs(a[0] - b[0]) >= minfrac * w:
                    vals.append(round(a[1], 2))
        return vals
    def _uniq(v):
        out = []
        for x in sorted(v):
            if not out or x - out[-1] > 0.05:
                out.append(x)
        return out
    c.setFont("Helvetica", 6.5)
    xsd = _uniq([x0, x1] + _axis("crease", True, 0.2))
    ty = Y(y1) + 6 * mm
    for a, b in zip(xsd[:-1], xsd[1:]):
        c.line(X(a), ty, X(b), ty); c.line(X(a), ty - 1.3 * mm, X(a), ty + 1.3 * mm); c.line(X(b), ty - 1.3 * mm, X(b), ty + 1.3 * mm)
        if (b - a) * sc >= 8:
            c.drawCentredString((X(a) + X(b)) / 2, ty + 1.5 * mm, f"{b - a:.1f}")
    ysd = _uniq([y0, y1] + _axis("crease", False, 0.2) + _axis("perf", False, 0.2))
    lx0 = X(x0) - 6 * mm
    for a, b in zip(ysd[:-1], ysd[1:]):
        c.line(lx0, Y(a), lx0, Y(b)); c.line(lx0 - 1.3 * mm, Y(a), lx0 + 1.3 * mm, Y(a)); c.line(lx0 - 1.3 * mm, Y(b), lx0 + 1.3 * mm, Y(b))
        if (b - a) * sc >= 8:
            c.saveState(); c.translate(lx0 - 1.8 * mm, (Y(a) + Y(b)) / 2); c.rotate(90); c.drawCentredString(0, 0, f"{b - a:.1f}"); c.restoreState()
    c.setFont("Helvetica", 7)
    # title block
    c.setLineWidth(0.4); c.rect(10 * mm, 8 * mm, (PW - 20) * mm, 31 * mm)
    c.setFont("Helvetica-Bold", 12); c.drawString(14 * mm, 33 * mm, (name or "box")[:60])
    c.setFont("Helvetica", 8)
    info = [f"Flat size: {w:.1f} x {h:.1f} mm", meta.get("dims", ""), meta.get("board", ""), meta.get("template", ""),
            datetime.date.today().isoformat() + ("   (scaled %.0f%%)" % (sc * 100) if sc < 0.999 else "   scale 1:1")]
    for i, line in enumerate([l for l in info if l]):
        c.drawString(14 * mm, (28 - 4.2 * i) * mm, line)
    lx = PW * mm * 0.55
    c.setFont("Helvetica", 8); c.drawString(lx, 33 * mm, "Legend")
    for i, role in enumerate(("cut", "crease", "perf", "groove")):
        col = ROLE_STYLE[role]; hx = col[2].lstrip("#"); c.setStrokeColorRGB(*(int(hx[k:k + 2], 16) / 255 for k in (0, 2, 4)))
        c.setDash((2, 1.5) if col[3] else ()); c.setLineWidth(0.8); yy2 = (28 - 4.2 * i) * mm
        c.line(lx, yy2 + 1 * mm, lx + 14 * mm, yy2 + 1 * mm); c.setDash(); c.setFillColorRGB(.2, .2, .2); c.drawString(lx + 17 * mm, yy2, col[1])
    c.setFont("Helvetica-Oblique", 6.5); c.setFillColorRGB(.4, .4, .4)
    c.drawString(14 * mm, 3.5 * mm, "Generated with NestBox. Verify against your die maker's standards before cutting steel.")
    c.showPage(); c.save()
    return buf.getvalue()


# --------------------------------------------------------------------------- starter set (built on the server, one request)
STARTER = [
    ("tuck_end", "Tuck-end 50×30×90", {"L": 50, "W": 30, "H": 90}), ("tuck_end", "Tuck-end 60×40×120", {"L": 60, "W": 40, "H": 120}),
    ("tuck_end", "Tuck-end 80×50×120", {"L": 80, "W": 50, "H": 120}), ("tuck_end", "Tuck-end 100×60×150 (invertida)", {"L": 100, "W": 60, "H": 150, "reverse": 1}),
    ("tuck_end", "Tuck-end 120×40×180", {"L": 120, "W": 40, "H": 180}), ("auto_bottom", "Fondo automático 80×60×120", {"L": 80, "W": 60, "H": 120}),
    ("auto_bottom", "Fondo automático 120×80×200", {"L": 120, "W": 80, "H": 200}), ("sleeve", "Funda 90×60×40", {"L": 90, "W": 60, "H": 40}),
    ("sleeve", "Funda 200×30×120", {"L": 200, "W": 30, "H": 120}), ("tray", "Bandeja 200×150×40", {"L": 200, "W": 150, "H": 40}),
    ("tray", "Bandeja 120×80×30", {"L": 120, "W": 80, "H": 30}), ("tray_lid", "Tapa para bandeja 200×150×40", {"L": 200, "W": 150, "H": 40}),
]


def seed_starter():
    """Adds the starter boxes that are not in the catalogue yet (by name). Returns how many were added."""
    have = {b["name"] for b in list_boxes()}
    n = 0
    for key, name, pr in STARTER:
        if name in have:
            continue
        p, paths = generate(key, pr)
        save_box({"name": name, "template": key, "params": p, "paths": paths, "notes": ""})
        n += 1
    return n
