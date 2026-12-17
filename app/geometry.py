"""Common geometry model for dielines + silhouette extraction."""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPolygon, Polygon
from shapely.ops import polygonize, unary_union

ROLES = ("cut", "crease", "perf", "bleed", "groove", "ignore")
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
    locked: bool = False  # role came from an explicit layer name: never auto-corrected
    kind: str = ""        # geometry hint: outline | outer | interior | hole | mixed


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
def guess_role(hint: str, rgb, dashed: bool):
    """Returns (role, locked). locked=True when the layer *name* decided it."""
    s = (hint or "").lower()
    if any(k in s for k in ("bleed", "sangr")):
        return "bleed", True
    if any(k in s for k in ("crease", "fold", "score", "bend", "hinge", "kiss", "rill", "hendid", "doblez", "pliegue")):
        return "crease", True
    if any(k in s for k in ("groove", "zurco", "serrat", "glue_groove", "glue groove", "dentad")):
        return "groove", True
    if "perf" in s:
        return "perf", True
    if any(k in s for k in ("cut", "die", "outline", "knife", "contour", "blade", "corte", "suaje")):
        return "cut", True
    if any(k in s for k in ("art", "text", "dim", "guide", "note", "safe", "print", "glue area", "mark", "sheet", "press_area", "colorbar", "info")):
        return "ignore", True
    if dashed:
        return "crease", False
    if rgb is not None:
        r, g, b = rgb
        if r > 180 and g < 110 and b < 110:  # red
            return "cut", False
        if r > 180 and b > 150 and g < 110:  # magenta
            return "cut", False
        if b > 150 and r < 120:  # blue / cyan
            return "crease", False
        if g > 150 and r < 120 and b < 150:  # green
            return "crease", False
    return "cut", False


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


def build_cut_regions(cut_paths):
    """cut_paths: list of (pts_mm (n,2), closed). Returns (regions, warnings) -- the actual cut
    material, holes and all: unlike build_silhouette (which deliberately fills every window/hole,
    because nesting/packing only cares about the outer part shape), this keeps any closed loop
    that is strictly inside another one as a real interior hole. Used by the folding model, which
    needs to know a drawn-in window is an opening in the panel, not more solid material.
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
    if closed_polys:
        big = max(closed_polys, key=lambda g: g.area)
        if all(abs(a - b) < 0.5 for a, b in zip(big.bounds, allgeom.bounds)):
            out = big
            for g in closed_polys:
                if g is big or g.area >= big.area:
                    continue
                if big.buffer(0.05).contains(g):  # strictly interior -> it's a hole, not a separate solid
                    out = out.difference(g)
            if not out.is_valid:
                out = out.buffer(0)
            return _simplify(out), warns
    # same fallback ladder as build_silhouette, just without the hole-filling _exteriors() step --
    # most real dielines (many small flap/panel outlines, not one single closed loop) land here
    # rather than in the single-outline shortcut above, so this path needs the same hole-keeping
    # care: polygonize() already hands back the annulus WITH its hole as a real interior ring, but
    # a plain unary_union(faces) would still re-merge the separately-polygonized disc face right
    # back into that hole, erasing it again. Instead, keep
    # only the faces that are NOT themselves contained inside another (bigger) face, union those,
    # and only then subtract whichever faces WERE contained -- so a genuinely nested face (the
    # window) ends up subtracted (a hole), never unioned back in (solid).
    try:
        snapped = shapely.set_precision(allgeom, 0.02)
        faces = list(polygonize(snapped))
    except Exception:
        faces = []
    if faces:
        n = len(faces)
        # test containment against each face's own OUTER ring only, ignoring any interiors it may
        # already have from polygonize -- a face that already carries this same window as its own
        # hole (e.g. "left" above) would otherwise fail .contains() for a geometry sitting exactly
        # in that hole, since contains() correctly excludes a polygon's own excluded/hole area
        solid = [Polygon(f.exterior) for f in faces]
        parent = [None] * n
        for i in range(n):
            for j in range(n):
                if i == j or faces[j].area <= faces[i].area:
                    continue
                if solid[j].buffer(0.05).contains(faces[i]) and (parent[i] is None or faces[j].area < faces[parent[i]].area):
                    parent[i] = j
        top = [faces[i] for i in range(n) if parent[i] is None]
        u = unary_union(top) if top else unary_union(faces)
        if not u.is_valid:
            u = u.buffer(0)
        for i in range(n):
            if parent[i] is not None and u.buffer(0.05).contains(faces[i]):
                u = u.difference(faces[i])
        if not u.is_valid:
            u = u.buffer(0)
        if u.area > 0:
            return _simplify(u), warns
    sil, w = build_silhouette(cut_paths)
    return sil, warns + w


def _simplify(g):
    if g is None:
        return g
    s = g.simplify(0.02, preserve_topology=True)
    return s if (not s.is_empty and s.is_valid) else g


# --------------------------------------------------------------------------- geometry-based role inference
def _strict_sil(paths):
    """Closed outline from these paths only (no gap bridging / hull). None if they don't enclose anything."""
    lines, closed = [], []
    for pts, c in paths:
        if len(pts) < 2:
            continue
        lines.append(LineString(pts))
        if c and len(pts) >= 4:
            pg = Polygon(pts)
            if not pg.is_valid:
                pg = pg.buffer(0)
            if pg.area > 1e-6:
                closed.append(pg)
    if not lines:
        return None
    allg = unary_union(lines)
    if closed:
        big = max(closed, key=lambda g: g.area)
        if all(abs(a - b) < 0.5 for a, b in zip(big.bounds, allg.bounds)):
            return _exteriors([big])
    try:
        faces = list(polygonize(shapely.set_precision(allg, 0.02)))
    except Exception:
        faces = []
    return _exteriors([unary_union(faces)]) if faces else None


def infer_roles(d):
    """Use geometry to correct colour-based role guesses.

    outline  : lies on the outer cut contour           -> cut
    outer    : a line group wrapping the whole carton  -> bleed (offset outward)
    interior : open lines inside the carton            -> crease
    hole     : closed shapes inside the carton         -> cut (windows / holes)
    """
    by = {k: [] for k in d.groups}
    for pts, closed, k in d.mm_paths():
        by[k].append((pts, closed))
    # --- nested outline groups (e.g. bleed ring around the cut ring): decided by geometry, not colour
    rings = []
    for k, g in d.groups.items():
        ps = [(p, c) for p, c in by[k] if len(p) >= 2]
        if g.locked or not ps:
            continue
        lens = [LineString(p).length for p, _ in ps]
        if sum(lens) <= 0 or max(lens) < 0.8 * sum(lens):
            continue
        try:
            sil, _w = build_silhouette(ps)
        except ValueError:
            continue
        if sil.area > 0 and sil.boundary.length >= 0.7 * sum(lens):
            rings.append((sil.area, k, sil))
    rings.sort(key=lambda r: -r[0])
    nested = False
    cut_keys = [k for k, g in d.groups.items() if g.role == "cut"]
    ref = None
    if len(rings) >= 2 and rings[1][2].intersection(rings[0][2].buffer(0.5)).area >= 0.85 * rings[1][2].area and rings[1][0] > 0.5 * rings[0][0]:
        d.groups[rings[0][1]].role = "bleed"
        d.groups[rings[1][1]].role = "cut"
        ref = rings[1][2]; nested = True
    try:
        if ref is None and cut_keys:
            ref, _ = build_silhouette([p for k in cut_keys for p in by[k]])
    except ValueError:
        ref = None
    if ref is None:
        best = None
        for k, ps in by.items():
            sil = _strict_sil(ps)
            if sil is not None and (best is None or sil.area > best[0]):
                best = (sil.area, k, sil)
        if best is None:
            return
        ref = best[2]
        if not d.groups[best[1]].locked:
            d.groups[best[1]].role = "cut"
    band = ref.boundary.buffer(0.4)
    inner = ref.buffer(-0.4)
    outer = ref.buffer(0.4)
    for k, g in d.groups.items():
        ps = [(p, c) for p, c in by[k] if len(p) >= 2]
        if not ps:
            continue
        try:
            lines = unary_union([LineString(p) for p, _ in ps])
            total = lines.length
            if total <= 0:
                continue
            on = lines.intersection(band).length / total
            inside = lines.intersection(inner).length / total
            outside = lines.difference(outer).length / total
        except Exception:
            continue
        closed_len = sum(LineString(p).length for p, c in ps if c)
        closed_frac = closed_len / sum(LineString(p).length for p, _ in ps)
        if on >= 0.6:
            g.kind = "outline"
            if not g.locked and g.role not in ("cut",):
                g.role = "cut"
        elif outside >= 0.8:
            g.kind = "outer"
            if not g.locked:
                g.role = "bleed"
        elif inside >= 0.8:
            g.kind = "hole" if closed_frac >= 0.7 else "interior"
            if not g.locked:
                if g.kind == "hole":
                    g.role = "cut"
                elif g.role == "cut":
                    g.role = "crease"
        else:
            g.kind = "mixed"
            if nested and not g.locked and g.role == "cut" and outside < 0.1:
                g.role = "crease"


# --------------------------------------------------------------------------- stray elements (rulers, marks, dimension lines)
def find_strays(d, tol: float = 0.6):
    """Indices of paths that are not part of the carton: dangling cut lines (open chains with a free end, e.g. dimension
    lines and tick marks drawn in the cut colour) and islands away from the main die (rulers, colour bars, legends).
    Conservative: if the pruning would remove a large share of the cut length (outline with gaps), nothing is flagged."""
    mp = d.mm_paths()
    allp = np.vstack([m[0] for m in mp]) if mp else np.zeros((1, 2))
    tol = tol * max(1.0, float(np.hypot(*(allp.max(axis=0) - allp.min(axis=0)))) / 250.0)   # drawn at a bigger scale -> looser tolerance
    act = [i for i, (_p, _c, k) in enumerate(mp) if d.groups[k].role in ("cut", "crease", "perf", "groove")]
    cut = [i for i in act if d.groups[mp[i][2]].role == "cut"]
    if len(cut) < 2:
        return []
    line = {i: LineString(mp[i][0]) for i in act if len(mp[i][0]) >= 2}
    ln = {i: line[i].length for i in line}
    alive = set(i for i in cut if i in line)
    total = sum(ln[i] for i in alive) or 1.0

    def touches(pt, i):
        P = shapely.Point(pt)
        return any(j != i and line[j].distance(P) <= tol for j in act if j in line and (j in alive or j not in cut))
    pruned = []
    for _ in range(30):
        drop = []
        for i in sorted(alive):
            pts, closed, _k = mp[i]
            if closed or len(pts) < 2:
                continue
            e0, e1 = tuple(pts[0]), tuple(pts[-1])
            if not touches(e0, i) or not touches(e1, i):
                drop.append(i)
        if not drop:
            break
        alive -= set(drop); pruned += drop
    if sum(ln[i] for i in pruned) > 0.4 * total:
        return []
    out = set(pruned)
    keep = [i for i in alive]
    if len(keep) < 2:
        return sorted(out)
    # islands: connected components of the surviving cut lines; the biggest one is the die
    comps, seen = [], set()
    for s0 in keep:
        if s0 in seen:
            continue
        comp, st = [], [s0]; seen.add(s0)
        while st:
            a = st.pop(); comp.append(a)
            for b in keep:
                if b not in seen and line[a].distance(line[b]) <= tol:
                    seen.add(b); st.append(b)
        comps.append(comp)
    if len(comps) > 1:
        def bb(c):
            g = unary_union([line[i] for i in c]); x0, y0, x1, y1 = g.bounds
            return (x1 - x0) * (y1 - y0)
        main = max(comps, key=bb)
        try:
            msil, _w = build_silhouette([(mp[i][0], mp[i][1]) for i in main])
            region = msil.buffer(0.5)
        except Exception:
            region = unary_union([line[i] for i in main]).convex_hull.buffer(0.5)
        for c in comps:
            if c is main:
                continue
            if not unary_union([line[i] for i in c]).within(region):
                out.update(c)
    # creases/perfs that belong to a stray island (touch it and are far from the main die)
    if out:
        main_region = region if len(comps) > 1 else None
        for i in act:
            if i in out or i in cut:
                continue
            if any(line[i].distance(line[j]) <= tol for j in out if j in line) and (main_region is None or not line[i].within(main_region)):
                out.add(i)
    return sorted(out)
