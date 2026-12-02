"""Largest free rectangles left on a sheet (to save them as remnants)."""
from __future__ import annotations

import numpy as np
from PIL import Image, ImageDraw
from shapely import affinity
from shapely.ops import unary_union

from .nesting import rot_geom


def free_rectangles(sils, placements, blocked, spec, gap, res=4.0, top=3, min_side=80.0):
    """Maximal empty axis-aligned rectangles inside the sheet (not only the press-usable area)."""
    W, H = spec.width, spec.height
    nx, ny = int(W // res), int(H // res)
    if nx < 2 or ny < 2:
        return []
    polys = [affinity.translate(rot_geom(sils[p.design], p.rot), p.tx, p.ty).buffer(gap / 2.0) for p in placements]
    polys += list(blocked or [])
    im = Image.new("L", (nx, ny), 0)
    dr = ImageDraw.Draw(im)
    for g in polys:
        for pg in (g.geoms if hasattr(g, "geoms") else [g]):
            dr.polygon([(x / res, ny - y / res) for x, y in pg.exterior.coords], fill=255, outline=255)
    occ = np.asarray(im)[::-1] > 0          # occ[row=y, col=x]
    free = ~occ
    # classic largest-rectangle-in-binary-matrix, collecting several disjoint-ish candidates
    out = []
    work = free.copy()
    for _ in range(top * 3):
        best = (0, None)
        h = np.zeros(nx, int)
        for y in range(ny):
            h = np.where(work[y], h + 1, 0)
            st = []
            for x in range(nx + 1):
                cur = h[x] if x < nx else 0
                start = x
                while st and st[-1][1] >= cur:
                    sx, sh = st.pop()
                    area = sh * (x - sx)
                    if area > best[0]:
                        best = (area, (sx, y - sh + 1, x, y + 1))
                    start = sx
                st.append((start, cur))
        if best[1] is None:
            break
        x0, y0, x1, y1 = best[1]
        w, hh = (x1 - x0) * res, (y1 - y0) * res
        if min(w, hh) < min_side:
            break
        out.append({"x": x0 * res, "y": y0 * res, "w": round(w, 1), "h": round(hh, 1), "area_mm2": round(w * hh)})
        work[y0:y1, x0:x1] = False
        if len(out) >= top:
            break
    return out
