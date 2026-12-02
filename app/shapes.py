"""Simple parametric parts for cutting jobs (MDF, acrylic, wood, labels)."""
from __future__ import annotations

import math

from shapely.geometry import Polygon

KINDS = ("rect", "rrect", "circle", "ellipse", "slot", "polygon")


def _arc(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def make_shape(kind, w=0.0, h=0.0, r=0.0, points=None, seg_mm=0.5):
    """Returns a shapely Polygon with its bbox min at (0,0). Curves are polylines (chord error ~0.02 mm)."""
    if kind == "rect":
        pts = [(0, 0), (w, 0), (w, h), (0, h)]
    elif kind == "rrect":
        r = max(0.0, min(r, w / 2, h / 2))
        if r < 0.01:
            pts = [(0, 0), (w, 0), (w, h), (0, h)]
        else:
            n = max(6, int(math.ceil(math.pi / 2 * r / max(seg_mm, 0.05))))
            pts = _arc(w - r, r, r, -90, 0, n) + _arc(w - r, h - r, r, 0, 90, n) + _arc(r, h - r, r, 90, 180, n) + _arc(r, r, r, 180, 270, n)
    elif kind in ("circle", "ellipse"):
        a, b = (w / 2, w / 2) if kind == "circle" else (w / 2, h / 2)
        n = max(24, int(math.ceil(math.pi * (a + b) / max(seg_mm, 0.05))))
        pts = [(a + a * math.cos(2 * math.pi * i / n), b + b * math.sin(2 * math.pi * i / n)) for i in range(n)]
    elif kind == "slot":  # obround, w x h (ends semicircular on the short side)
        rr = min(w, h) / 2
        n = max(8, int(math.ceil(math.pi * rr / max(seg_mm, 0.05))))
        if w >= h:
            pts = _arc(w - rr, rr, rr, -90, 90, n) + _arc(rr, rr, rr, 90, 270, n)
        else:
            pts = _arc(rr, h - rr, rr, 0, 180, n) + _arc(w - rr, rr, rr, 180, 360, n)
    elif kind == "polygon":
        pts = [tuple(map(float, p)) for p in (points or [])]
        if len(pts) < 3:
            raise ValueError("polygon needs at least 3 points")
    else:
        raise ValueError(f"unknown shape {kind}")
    poly = Polygon(pts).buffer(0)
    if poly.is_empty or poly.area <= 0:
        raise ValueError("empty shape")
    if poly.geom_type != "Polygon":
        poly = max(poly.geoms, key=lambda g: g.area)
    from shapely import affinity
    b = poly.bounds
    return affinity.translate(poly, -b[0], -b[1])
