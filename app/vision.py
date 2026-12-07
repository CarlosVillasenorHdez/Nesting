"""Basic defect detection on a photo of a board (knots, stains, dark cracks). Heuristic, needs human review."""
from __future__ import annotations

import io
import math

import numpy as np
from PIL import Image, ImageOps
from shapely.geometry import MultiPoint, Polygon


def detect_defects(data: bytes, width_mm: float, height_mm: float, sensitivity=2.2, min_area_mm2=150.0,
                   margin_mm=6.0, merge_mm=12.0, mode="dark", max_n=60):
    """The photo is assumed to show the whole board (width x height mm, y up).

    Returns (polygons_mm, info). Polygons are convex hulls of each detected blob, grown by `margin_mm`.
    sensitivity: lower = more detections (threshold = sensitivity * std of local contrast).
    mode: dark (knots, stains) | both (also unusually light areas).
    """
    from scipy import ndimage as ndi            # lazy: the server stays light until a photo is analysed
    im = Image.open(io.BytesIO(data))
    im = ImageOps.exif_transpose(im).convert("L")
    long_side = max(im.size)
    if long_side > 900:
        k = 900 / long_side
        im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.BILINEAR)
    a = np.asarray(im, dtype=np.float32)
    H, W = a.shape
    pxx, pxy = width_mm / W, height_mm / H            # mm per pixel
    px_mm = math.sqrt(pxx * pxy)
    sm = ndi.gaussian_filter(a, max(1.0, 3.0 / px_mm))                      # smooth grain (~3 mm)
    bg = ndi.gaussian_filter(a, max(8.0, 70.0 / px_mm))                     # slow background (~70 mm)
    diff = bg - sm if mode == "dark" else np.abs(bg - sm)
    sd = float(np.std(diff)) or 1.0
    mask = diff > sensitivity * sd
    close_px = max(1, int(round(merge_mm / 2 / px_mm)))
    mask = ndi.binary_closing(mask, structure=np.ones((3, 3)), iterations=close_px)
    mask = ndi.binary_opening(mask, structure=np.ones((3, 3)), iterations=1)
    mask = ndi.binary_fill_holes(mask)
    lab, n = ndi.label(mask)
    out = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        area = len(xs) * pxx * pxy
        if area < min_area_mm2:
            continue
        pts = [(float(x) * pxx, float(H - y) * pxy) for x, y in zip(xs[::max(1, len(xs) // 400)], ys[::max(1, len(xs) // 400)])]
        hull = MultiPoint(pts).convex_hull
        if hull.geom_type != "Polygon":
            hull = hull.buffer(max(2.0, math.sqrt(area) / 3))
        hull = hull.buffer(margin_mm, quad_segs=3).intersection(Polygon([(0, 0), (width_mm, 0), (width_mm, height_mm), (0, height_mm)]))
        if hull.is_empty:
            continue
        if hull.geom_type != "Polygon":
            hull = max(hull.geoms, key=lambda g: g.area)
        hull = hull.simplify(0.8)
        out.append((area, [[round(x, 1), round(y, 1)] for x, y in list(hull.exterior.coords)[:-1]]))
    out.sort(key=lambda t: -t[0])
    polys = [p for _a, p in out[:max_n]]
    return polys, {"found": len(out), "image_px": [W, H], "mm_per_px": round(px_mm, 3), "threshold": round(sensitivity * sd, 2)}
