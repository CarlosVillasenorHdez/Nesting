"""Folding model of a dieline: panels, hinges, fold sequence, glue flap and glue grooves.

Everything is computed in dieline millimetres (y up). The model is a *kinematic* approximation:
every crease folds 90 degrees towards the inside of the carton (printed side outside). It does not
simulate collisions, board thickness or crash-lock bottoms.
"""
from __future__ import annotations

import math

import numpy as np
from shapely.geometry import LineString, MultiLineString, Point, Polygon
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree

PAR_TOL = 8.0  # degrees: hinges closer than this are "parallel"


def _polys(g):
    return list(g.geoms) if hasattr(g, "geoms") else [g]


def _ang(u):
    return math.degrees(math.atan2(u[1], u[0])) % 180.0


def _adiff(a, b):
    d = abs(a - b) % 180.0
    return min(d, 180.0 - d)


def _lines_of(g):
    if g.is_empty:
        return []
    if g.geom_type == "LineString":
        return [g]
    return [x for x in getattr(g, "geoms", []) if x.geom_type == "LineString"]


def _scale(cut_sil):
    """Tolerances are tuned for ~250 mm dies; a die drawn at a bigger scale (units guessed wrong, large cartons) needs proportionally looser ones."""
    x0, y0, x1, y1 = cut_sil.bounds
    return max(1.0, math.hypot(x1 - x0, y1 - y0) / 250.0)


def build_panels(cut_sil, crease_paths, ext=0.7):
    """Faces of (outer contour + crease lines). Returns (faces, crease_union)."""
    K = _scale(cut_sil); ext = ext * K
    lines = []
    for pg in _polys(cut_sil):
        lines.append(pg.exterior)
        lines += list(pg.interiors)
    bound = unary_union(lines)
    raw = []
    for pts, closed in crease_paths:
        pts = [tuple(map(float, p)) for p in pts]
        if closed and pts[0] != pts[-1]:
            pts.append(pts[0])
        if len(pts) >= 2:
            raw.append((pts, closed))
    allcr = unary_union([LineString(p) for p, _c in raw]) if raw else LineString()
    cl = []
    for idx, (pts, closed) in enumerate(raw):
        if not closed:
            me = LineString(pts)
            others = unary_union([bound] + [LineString(q) for j, (q, _c) in enumerate(raw) if j != idx])
            for end in (0, 1):
                P = pts[0] if end == 0 else pts[-1]
                Q = pts[1] if end == 0 else pts[-2]
                L = math.hypot(P[0] - Q[0], P[1] - Q[1])
                if L <= 1e-6:
                    continue
                ux, uy = (P[0] - Q[0]) / L, (P[1] - Q[1]) / L
                e = ext
                if others.distance(Point(P)) > 0.8 * K:  # free end (e.g. tuck crease ending at a notch): reach the contour
                    ray = LineString([P, (P[0] + ux * 8.0 * K, P[1] + uy * 8.0 * K)])
                    hit = ray.intersection(bound)
                    if not hit.is_empty:
                        pts_h = [h for h in (list(hit.geoms) if hasattr(hit, "geoms") else [hit]) if h.geom_type == "Point"]
                        if pts_h:
                            e = min(h.distance(Point(P)) for h in pts_h) + 0.3 * K
                nx, ny = P[0] + ux * e, P[1] + uy * e
                if end == 0:
                    pts[0] = (nx, ny)
                else:
                    pts[-1] = (nx, ny)
        cl.append(LineString(pts))
    crease_union = unary_union(cl) if cl else LineString()
    net = unary_union(lines + cl)
    faces = []
    for f in polygonize(net):
        if f.area < 3.0 * K * K:
            continue
        if cut_sil.buffer(0.3 * K).contains(f.representative_point()):
            faces.append(f.buffer(0))
    return faces, crease_union


def _split_windows(faces, cu):
    """A closed CUT loop that is fully enclosed in another face and shares no crease with
    anything (a hand-drawn "ventana" -- a hole, like a viewing window in a box wall) is its own
    polygonize() face just like any other, but it is not a fold panel: nothing hinges it to the
    rest of the box, so left alone it shows up as an orphan "panel" that floats unattached in the
    3D view and gets an arbitrary role. Pull any such face out of the panel list and record it as
    an extra interior hole of whichever other face actually contains it; the containing face's
    hole is then rendered as a true cut-through (fold3d.js already turns a face's `holes` into a
    THREE.Shape hole), not as a second, disconnected panel. Returns (faces_without_windows, extra_holes)
    where extra_holes maps an index INTO THE RETURNED faces LIST to a list of extra hole rings
    (each a list of [x, y] points) to merge into that face's own `holes`.
    """
    if not faces:
        return faces, {}
    K = _scale(unary_union(faces)) if len(faces) > 1 else 1.0
    cbuf = cu.buffer(0.8 * K) if not cu.is_empty else None
    tree = STRtree(faces)
    touches_crease = [False] * len(faces)
    for i, fi in enumerate(faces):
        for j in tree.query(fi.buffer(0.2)):
            j = int(j)
            if j == i or cbuf is None:
                continue
            sh = fi.boundary.intersection(faces[j].boundary)
            if not sh.is_empty and sh.intersection(cbuf).length >= 1.0 * K:
                touches_crease[i] = True
                break
    window_idx, extra_holes_old = set(), {}
    for i, fi in enumerate(faces):
        if touches_crease[i]:
            continue
        containers = [j for j, fj in enumerate(faces) if j != i and fj.area > fi.area and fj.buffer(0.05 * K).contains(fi)]
        if not containers:
            continue  # an isolated face with no container is NOT a window (e.g. a loose scrap) -- leave it as its own panel, same as before
        container = min(containers, key=lambda j: faces[j].area)
        window_idx.add(i)
        extra_holes_old.setdefault(container, []).append([[round(x, 3), round(y, 3)] for x, y in fi.exterior.coords])
    if not window_idx:
        return faces, {}
    keep = [i for i in range(len(faces)) if i not in window_idx]
    old_to_new = {old: new for new, old in enumerate(keep)}
    return [faces[i] for i in keep], {old_to_new[k]: v for k, v in extra_holes_old.items() if k in old_to_new}


def analyse(cut_sil, crease_paths, glue="auto", forced=None):
    """glue: 'auto' | 'none' | panel index (int, 0-based in the returned order).
    forced: optional {panel index (0-based, same order): role} manual override, applied after the
    automatic root/body/glue/dust/close/tuck classification -- lets the user correct a panel the
    auto-detector got wrong (this is layered on top of, and independent from, the dedicated `glue`
    mechanism above: it does not accept role "glue", use `glue` for that)."""
    warnings = []
    faces, cu = build_panels(cut_sil, crease_paths)
    if len(faces) < 2:
        return {"panels": [], "steps": [], "root": None, "glue": None, "warnings": ["no_panels"], "bbox": list(cut_sil.bounds)}
    faces, window_holes = _split_windows(faces, cu)
    if len(faces) < 2:
        return {"panels": [], "steps": [], "root": None, "glue": None, "warnings": ["no_panels"], "bbox": list(cut_sil.bounds)}
    # human order: top to bottom bands, then left to right -- re-key window_holes (by face identity,
    # not index) across the sort so each extra hole still lands on the right face afterwards
    face_holes = {id(faces[k]): v for k, v in window_holes.items()}
    bh = max(10.0, (cut_sil.bounds[3] - cut_sil.bounds[1]) / 12)
    faces.sort(key=lambda f: (round(-f.centroid.y / bh), f.centroid.x))
    window_holes = {k: face_holes[id(f)] for k, f in enumerate(faces) if id(f) in face_holes}
    n = len(faces)
    tree = STRtree(faces)
    K = _scale(cut_sil)
    cbuf = cu.buffer(0.8 * K) if not cu.is_empty else None
    hinges = {}  # (i,j) -> dict
    for i, fi in enumerate(faces):
        for j in tree.query(fi.buffer(0.2)):
            j = int(j)
            if j <= i:
                continue
            sh = fi.boundary.intersection(faces[j].boundary)
            if sh.is_empty or sh.length < 1.0 * K or cbuf is None:
                continue
            ln = sh.intersection(cbuf).length
            if ln < 0.6 * sh.length or ln < 1.0 * K:
                continue
            segs = _lines_of(sh)
            pts = np.array([c for s in segs for c in s.coords]) if segs else None
            if pts is None or len(pts) < 2:
                continue
            c0 = pts.mean(axis=0)
            _u, _s, vt = np.linalg.svd(pts - c0)
            u = vt[0]
            proj = (pts - c0) @ u
            mid = c0 + u * (proj.max() + proj.min()) / 2
            hinges[(i, j)] = {"p": mid, "u": u, "len": float(proj.max() - proj.min()), "ang": _ang(u)}
    if not hinges:
        return {"panels": [], "steps": [], "root": None, "glue": None, "warnings": ["no_hinges"], "bbox": list(cut_sil.bounds)}
    adj = {i: [] for i in range(n)}
    for (i, j), h in hinges.items():
        adj[i].append((j, h)); adj[j].append((i, h))
    area = [f.area for f in faces]

    # ---- body row: largest connected set of panels through hinges of one direction class
    classes = []
    for h in hinges.values():
        if not any(_adiff(h["ang"], c) < PAR_TOL for c in classes):
            classes.append(h["ang"])
    best = None
    for c in classes:
        seen, comps = set(), []
        for s in range(n):
            if s in seen:
                continue
            comp, st = [], [s]
            seen.add(s)
            while st:
                a = st.pop(); comp.append(a)
                for b, h in adj[a]:
                    if b not in seen and _adiff(h["ang"], c) < PAR_TOL:
                        seen.add(b); st.append(b)
            comps.append(comp)
        def _perp(cc, c=c):
            cs_ = set(cc)
            return sum(1 for (i, j), h in hinges.items() if (i in cs_) != (j in cs_) and _adiff(h["ang"], c) >= PAR_TOL)

        # the real body row carries the closures: prefer long chains with many flaps hinged across the other direction
        comp = max(comps, key=lambda cc: (len(cc) >= 3, _perp(cc) if len(cc) >= 3 else 0, sum(area[k] for k in cc), len(cc)))
        key = (len(comp) >= 3, _perp(comp) if len(comp) >= 3 else 0, sum(area[k] for k in comp), len(comp))
        if best is None or key > best[0]:
            best = (key, c, comp)
    _k, dom, row = best
    rowset = set(row)
    root = max(row, key=lambda k: area[k])

    parent = {root: None}; hinge_of = {}; depth = {root: 0}; order = [root]
    # row tree
    q = [root]
    while q:
        a = q.pop(0)
        for b, h in adj[a]:
            if b in rowset and b not in parent and _adiff(h["ang"], dom) < PAR_TOL:
                parent[b] = a; hinge_of[b] = (a, h); depth[b] = 0; q.append(b); order.append(b)
    # closures: BFS from the whole row
    q = list(order)
    while q:
        a = q.pop(0)
        for b, h in adj[a]:
            if b not in parent:
                parent[b] = a; hinge_of[b] = (a, h)
                depth[b] = 1 if a in rowset else depth[a] + 1
                q.append(b)
    unreached = [k for k in range(n) if k not in parent]
    if unreached:
        warnings.append("unreached")

    # ---- glue flap
    ch = {k: [] for k in range(n)}
    for b, a in parent.items():
        if a is not None:
            ch[a].append(b)
    row_leaves = [k for k in row if k != root and not [c for c in ch[k] if c in rowset]]
    med = float(np.median([area[k] for k in row])) if row else 0
    glue_id = None
    cands = [k for k in row_leaves]
    if isinstance(glue, int) and 0 <= glue < n and glue in parent:
        glue_id = glue
    elif glue == "auto" and cands:
        g = min(cands, key=lambda k: area[k])
        if area[g] < 0.5 * med or (len(row) >= 5 and area[g] < 0.8 * med):
            glue_id = g

    # ---- steps
    d1 = [k for k in parent if k not in rowset and depth[k] == 1]
    maxd1 = max([area[k] for k in d1], default=0)
    role = {}
    for k in range(n):
        if k == root:
            role[k] = "root"
        elif k == glue_id:
            role[k] = "glue"
        elif k in rowset:
            role[k] = "body"
        elif depth.get(k, 9) == 1:
            role[k] = "close" if area[k] >= 0.6 * maxd1 else "dust"
        else:
            role[k] = "tuck"
    for k, r in (forced or {}).items():
        if isinstance(k, int) and 0 <= k < n and r in ("root", "body", "dust", "close", "tuck", "none"):
            role[k] = r
    steps = []
    for key, names in (("body", ("body",)), ("glue", ("glue",)), ("dust", ("dust",)), ("close", ("close",)), ("tuck", ("tuck",))):
        ids = [k for k in parent if parent[k] is not None and role[k] in names]
        if ids:
            steps.append({"key": key, "panels": ids})
    step_of = {k: si for si, s in enumerate(steps) for k in s["panels"]}

    panels = []
    for k, f in enumerate(faces):
        c = f.centroid
        p = {"id": k, "name": f"P{k + 1}", "poly": [[round(x, 3), round(y, 3)] for x, y in f.exterior.coords],
             "holes": [[[round(x, 3), round(y, 3)] for x, y in r.coords] for r in f.interiors] + window_holes.get(k, []),
             "area": round(area[k], 1), "centroid": [round(c.x, 3), round(c.y, 3)], "role": role.get(k, "none"),
             "depth": depth.get(k), "parent": parent.get(k), "step": step_of.get(k)}
        if k in hinge_of and parent[k] is not None:
            a, h = hinge_of[k]
            pc = np.array([c.x, c.y]); pp = h["p"]; u = h["u"].copy()
            nn = pc - pp; nn = nn - (nn @ u) * u
            nl = np.linalg.norm(nn)
            if nl > 1e-9:
                nn /= nl
            if u[0] * nn[1] - u[1] * nn[0] > 0:  # make (u x n).z < 0 -> panel folds towards -z
                u = -u
            p["hinge"] = {"p": [round(float(pp[0]), 3), round(float(pp[1]), 3)], "u": [round(float(u[0]), 5), round(float(u[1]), 5)], "len": round(h["len"], 2)}
            off = {"glue": 1, "dust": 1, "tuck": 3}.get(role[k], 0)
            p["offset"] = off
            # diagonal creases (crash-lock bottoms, gussets) are not simple 90 degree folds: keep that face flat
            ha = h["ang"] % 90.0
            p["diag"] = bool(min(ha, 90.0 - ha) > 8.0)
        panels.append(p)
    flat = set()
    for k in sorted(range(n), key=lambda i: depth.get(i, 99)):
        pk = parent.get(k)
        if pk is not None and (panels[k].get("diag") or pk in flat):
            flat.add(k)
    # a flap with diagonal creases (crash-lock bottom): only the face on the main hinge folds, the rest stays in its plane
    kids = {k: [] for k in range(n)}
    for k, pk in parent.items():
        if pk is not None:
            kids[pk].append(k)

    def sub(k):
        out = [k]
        for c in kids[k]:
            out += sub(c)
        return out
    for k in range(n):
        if k in parent and parent[k] is not None and k not in rowset and depth.get(k) == 1:
            tree = sub(k)
            if any(panels[j].get("diag") for j in tree[1:]):
                flat.update(tree[1:])
                for j in tree[1:]:   # lock tabs (leaf, axis-aligned) still fold up against the opposite wall
                    if not kids[j] and not panels[j].get("diag") and area[j] < 0.2 * area[k]:
                        flat.discard(j)
    for k in flat:
        panels[k]["flat"] = True
    if flat:  # crash-lock: the big bottom flaps overlap each other, stack them
        for i, k in enumerate(sorted(k for k in range(n) if role.get(k) == "close")):
            panels[k]["offset"] = 1 + 2 * (i % 2)
    # use each face's OUTER ring only (ignore window holes) -- this check is about whether the panel's
    # own outline is rectangular, and a window cut into an otherwise-rectangular panel legitimately
    # drops its (hole-subtracted) .area well below the bounding rectangle's, which used to trigger a
    # false "not rectangular" warning on every windowed panel.
    odd = [f"P{k + 1}" for k in range(n) if role.get(k) in ("root", "body") and faces[k].minimum_rotated_rectangle.area > 0 and Polygon(faces[k].exterior).area / faces[k].minimum_rotated_rectangle.area < 0.93]
    if odd:
        warnings.append("irregular:" + ",".join(odd))
    lost = [f"P{k + 1}" for k in range(n) if k not in parent]
    if lost:
        warnings = [w for w in warnings if w != "unreached"] + ["unreached:" + ",".join(lost)]
    return {"panels": panels, "steps": steps, "root": root, "glue": glue_id, "glue_candidates": cands, "body_angle": round(dom, 1),
            "warnings": warnings, "bbox": [round(v, 3) for v in cut_sil.bounds]}


def glue_grooves(poly_pts, pitch=3.0, angle=45.0, margin=2.0, max_lines=3000):
    """Parallel groove lines (pairs of points, mm) covering a glue flap, inset by `margin`."""
    pg = Polygon(poly_pts).buffer(0)
    reg = pg.buffer(-max(0.0, margin))
    if reg.is_empty or pitch <= 0.2:
        return []
    a = math.radians(angle); d = np.array([math.cos(a), math.sin(a)]); nv = np.array([-d[1], d[0]])
    b = reg.bounds; c = np.array([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); R = math.hypot(b[2] - b[0], b[3] - b[1])
    out = []
    k = -int(R / pitch)
    while k * pitch <= R and len(out) < max_lines:
        o = c + nv * (k * pitch)
        ln = LineString([tuple(o - d * R), tuple(o + d * R)]).intersection(reg)
        for s in _lines_of(ln):
            if s.length > 0.5:
                co = list(s.coords)
                out.append([(float(co[0][0]), float(co[0][1])), (float(co[-1][0]), float(co[-1][1]))])
        k += 1
    return out
