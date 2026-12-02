"""Common geometry model for dielines + silhouette extraction."""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPolygon, Polygon
from shapely.ops import polygonize, unary_union

ROLES = ("cut", "crease", "perf", "ignore")
UNIT_MM = {"mm": 1.0, "cm": 10.0, "m": 1000.0, "in": 25.4, "pt": 25.4 / 72.0, "px": 25.4 / 96.0}


@dataclass
class DPath:
    pts: np.ndarray  # (n, 2) native units, y-up
    closed: bool
    group: str


@dataclass
class Group:
    key: str
    label: str
    color: str  # '#rrggbb'
    dashed: bool
    role: str
    names: str = ""
    count: int = 0
    length: float = 0.0  # native units


@dataclass
class Dieline:
    id: str
    name: str
    source: str  # svg | pdf | dxf
    paths: list
    groups: dict
    unit_mm: float
    unit_guess: str
    warnings: list = field(default_factory=list)

    # ---- geometry in millimetres, shifted so the overall bbox starts at (0, 0)
    def mm_paths(self):
        if not self.paths:
            return []
        allpts = np.vstack([p.pts for p in self.paths]) * self.unit_mm
        mn = allpts.min(axis=0)
        return [(p.pts * self.unit_mm - mn, p.closed, p.group) for p in self.paths]

    def size_mm(self):
        mp = self.mm_paths()
        if not mp:
            return (0.0, 0.0)
        allpts = np.vstack([p[0] for p in mp])
        mx = allpts.max(axis=0)
        return (float(mx[0]), float(mx[1]))


# --------------------------------------------------------------------------- roles
def guess_role(hint: str, rgb, dashed: bool) -> str:
    s = (hint or "").lower()
    if any(k in s for k in ("crease", "fold", "score", "bend", "hinge", "kiss", "rill")):
        return "crease"
    if "perf" in s:
        return "perf"
    if any(k in s for k in ("cut", "die", "outline", "knife", "contour", "blade")):
        return "cut"
    if any(k in s for k in ("bleed", "art", "text", "dim", "guide", "note", "safe", "print", "glue area", "mark", "sheet", "press_area", "colorbar", "info")):
        return "ignore"
    if dashed:
        return "crease"
    if rgb is not None:
        r, g, b = rgb
        if r > 180 and g < 110 and b < 110:  # red
            return "cut"
        if r > 180 and b > 150 and g < 110:  # magenta
            return "cut"
        if b > 150 and r < 120:  # blue / cyan
            return "crease"
        if g > 150 and r < 120 and b < 150:  # green
            return "crease"
    return "cut"


def hex_to_rgb(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# --------------------------------------------------------------------------- silhouette
def _exteriors(polys):
    out = []
    for p in polys:
        if isinstance(p, Polygon) and not p.is_empty:
            out.append(Polygon(p.exterior))
        elif isinstance(p, MultiPolygon):
            out.extend(Polygon(q.exterior) for q in p.geoms)
    if not out:
        return None
    u = unary_union(out)
    if not u.is_valid:
        u = u.buffer(0)
    return u


def build_silhouette(cut_paths):
    """cut_paths: list of (pts_mm (n,2), closed). Returns (silhouette, warnings).

    The silhouette is the outer cut contour (windows/holes are filled).
    """
    warns = []
    lines, closed_polys = [], []
    for pts, closed in cut_paths:
        if len(pts) < 2:
            continue
        lines.append(LineString(pts))
        if closed and len(pts) >= 4:
            pg = Polygon(pts)
            if not pg.is_valid:
                pg = pg.buffer(0)
            if pg.area > 1e-6:
                closed_polys.append(pg)
    if not lines:
        raise ValueError("No cut lines found. Check the layer/colour roles.")
    allgeom = unary_union(lines)

    # 1) single closed outline that spans all the cut geometry
    if closed_polys:
        big = max(closed_polys, key=lambda g: g.area)
        if all(abs(a - b) < 0.5 for a, b in zip(big.bounds, allgeom.bounds)):
            return _simplify(_exteriors([big])), warns

    # 2) polygonize the noded cut network
    try:
        snapped = shapely.set_precision(allgeom, 0.02)
        faces = list(polygonize(snapped))
    except Exception:
        faces = []
    if faces:
        sil = _exteriors([unary_union(faces)])
        if sil is not None and sil.area > 0:
            return _simplify(sil), warns

    # 3) bridge small gaps: dilate the cut lines until they enclose a region, fill it, shrink back
    for r in (0.5, 1.5, 3.0):
        g = allgeom.buffer(r, join_style=2)
        geoms = list(g.geoms) if hasattr(g, "geoms") else [g]
        filled = [Polygon(q.exterior) for q in geoms if isinstance(q, Polygon) and len(q.interiors) > 0]
        if not filled:
            continue
        sil = unary_union(filled).buffer(-r, join_style=2)
        polys = [sil] if isinstance(sil, (Polygon, MultiPolygon)) else list(getattr(sil, "geoms", []))
        sil = _exteriors(polys)
        if sil is not None and sil.area > 0:
            warns.append(f"Cut outline was not closed; gaps up to {2*r:.1f} mm were bridged to find the shape.")
            return _simplify(sil), warns

    warns.append("Could not find a closed cut outline; using the convex hull of the cut lines (nesting will be conservative).")
    return _simplify(allgeom.convex_hull), warns


def _simplify(g):
    if g is None:
        return g
    s = g.simplify(0.02, preserve_topology=True)
    return s if (not s.is_empty and s.is_valid) else g
