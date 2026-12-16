"""Nesting engine for folding-carton dielines.

Two methods:
  * rect  - bounding-box packing: grids + two-block guillotine layouts with rotations.
  * shape - true-shape packing on a raster: searches periodic lattices (one or two orientations,
            e.g. alternate rows rotated 180 deg so tuck flaps interlock), then greedily fills the
            leftover space.  Rasterised masks are conservative (never overlap) and the final layout
            is re-verified with exact geometry.

Coordinate system: millimetres, y up.  The sheet origin (0,0) is bottom-left; the gripper edge is the
bottom edge (y = 0).  A placement is (rot, tx, ty): p_sheet = R(rot) @ p_die + (tx, ty).
"""
from __future__ import annotations

import math
import random
import time
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field

import numpy as np
from PIL import Image, ImageDraw
from shapely import affinity
from shapely.geometry import MultiPolygon, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree

# 2D affine matrices [a, b, d, e] for x' = a x + b y ; y' = d x + e y
ROT = {0: (1, 0, 0, 1), 90: (0, -1, 1, 0), 180: (-1, 0, 0, -1), 270: (0, 1, -1, 0)}


def _isq(r):
    return abs(r - round(r / 90.0) * 90.0) < 1e-9


def rot_geom(g, r):
    if _isq(r):
        return affinity.affine_transform(g, list(ROT[int(round(r)) % 360]) + [0, 0])
    return affinity.rotate(g, r, origin=(0, 0))


def rot_pts(pts, r):
    pts = np.asarray(pts, float)
    if _isq(r):
        a, b, d, e = ROT[int(round(r)) % 360]
    else:
        t = math.radians(r)
        a, b, d, e = math.cos(t), -math.sin(t), math.sin(t), math.cos(t)
    return np.column_stack([a * pts[:, 0] + b * pts[:, 1], d * pts[:, 0] + e * pts[:, 1]])


# --------------------------------------------------------------------------- specs
@dataclass
class SheetSpec:
    width: float
    height: float
    gripper: float = 0.0   # bottom edge (y = 0)
    tail: float = 0.0      # top edge
    left: float = 0.0
    right: float = 0.0
    bar: float = 0.0       # colour-bar / registration strip width
    bar_edge: str = "tail"  # gripper | tail | none

    def usable(self):
        x0, x1 = self.left, self.width - self.right
        y0, y1 = self.gripper, self.height - self.tail
        if self.bar > 0 and self.bar_edge == "gripper":
            y0 += self.bar
        elif self.bar > 0 and self.bar_edge == "tail":
            y1 -= self.bar
        return x0, y0, x1, y1


@dataclass
class NestOptions:
    gap: float = 3.0
    sheet_grain: str = "any"   # w | h | any   (direction the paper fibres run)
    mode: str = "auto"         # auto | rect | shape
    effort: str = "normal"     # fast | normal | thorough
    center: bool = True
    resolution: float = 0.0    # raster mm (0 = automatic)
    rot_step: int = 90         # allowed rotations: every `rot_step` degrees (90 = square only)
    blocked: list = field(default_factory=list)   # polygons (sheet mm) where nothing may be placed (knots, cracks, damaged zones)
    blocked_clear: float = 0.0  # extra clearance to blocked zones (effective min = max(this, gap/2))


def allowed_angles(sheet_grain, carton_grain, step=90, mode="grain"):
    """Rotations a design may take on the sheet.
    mode: "grain" obey the grain rule (default) | "flip" only 0/180 | "fixed" exactly as drawn (0) | "free" any rotation, grain ignored."""
    st = int(step) if int(step) > 0 and 90 % int(step) == 0 else 90
    if mode == "fixed":
        return [0]
    if mode == "flip":
        return [0, 180]
    if mode == "free" or sheet_grain == "any" or carton_grain == "any":
        return list(range(0, 360, st))
    same = (sheet_grain == "w" and carton_grain == "x") or (sheet_grain == "h" and carton_grain == "y")
    return [0, 180] if same else [90, 270]


@dataclass
class Part:
    sil: object                 # outline used for packing (cut outline, or bleed outline)
    name: str = ""
    carton_grain: str = "any"   # x | y | any  (grain direction on the dieline as drawn)
    quantity: int = 0           # requested run (0 = unknown)
    max_up: int = 0             # max cartons per sheet (0 = no limit)
    net_area: float = 0.0       # area of the cut outline (for utilisation)
    rot_mode: str = "grain"     # grain | flip | fixed | free  (see allowed_angles)

    def rots(self, opts):
        return allowed_angles(opts.sheet_grain, self.carton_grain, opts.rot_step, self.rot_mode)


@dataclass
class Placement:
    rot: float
    tx: float
    ty: float
    design: int = 0


@dataclass
class NestResult:
    placements: list
    method: str
    notes: list = field(default_factory=list)
    seconds: float = 0.0


# --------------------------------------------------------------------------- rectangular
def _grid_n(length, size, gap):
    if size > length + 1e-9:
        return 0
    return int(math.floor((length + gap) / (size + gap) + 1e-9))


def rect_nest(sil, spec: SheetSpec, opts: NestOptions, rots):
    rots = [r for r in rots if _isq(r)]
    ux0, uy0, ux1, uy1 = spec.usable()
    Uw, Uh = ux1 - ux0, uy1 - uy0
    minx, miny, maxx, maxy = sil.bounds
    bw, bh = maxx - minx, maxy - miny
    gap = opts.gap

    orients = []  # (name, w, h, rot)
    if 0 in rots or 180 in rots:
        orients.append(("P", bw, bh, 0 if 0 in rots else 180))
    if 90 in rots or 270 in rots:
        orients.append(("L", bh, bw, 90 if 90 in rots else 270))

    best = (0, None)

    def consider(count, blocks):
        nonlocal best
        # tie-break: fewer blocks
        key = (count, -len(blocks))
        if best[1] is None or key > (best[0], -len(best[1])):
            best = (count, blocks)

    # blocks: list of (orient_idx, x, y, nx, ny)
    for i, (_, w, h, _r) in enumerate(orients):
        nx, ny = _grid_n(Uw, w, gap), _grid_n(Uh, h, gap)
        if nx and ny:
            consider(nx * ny, [(i, 0.0, 0.0, nx, ny)])
    for i, (_, wa, ha, _ra) in enumerate(orients):
        for j, (_, wb, hb, _rb) in enumerate(orients):
            # vertical split: A on the left (k columns), B fills the right
            nxa, nya = _grid_n(Uw, wa, gap), _grid_n(Uh, ha, gap)
            for k in range(1, nxa + 1):
                used = k * wa + (k - 1) * gap
                rem = Uw - used - gap
                nxb, nyb = _grid_n(rem, wb, gap), _grid_n(Uh, hb, gap)
                if nxb and nyb and nya:
                    consider(k * nya + nxb * nyb,
                             [(i, 0.0, 0.0, k, nya), (j, used + gap, 0.0, nxb, nyb)])
            # horizontal split: A at the bottom (k rows), B fills the top
            for k in range(1, nya + 1):
                used = k * ha + (k - 1) * gap
                rem = Uh - used - gap
                nyb, nxb = _grid_n(rem, hb, gap), _grid_n(Uw, wb, gap)
                if nxb and nyb and nxa:
                    consider(k * nxa + nxb * nyb,
                             [(i, 0.0, 0.0, nxa, k), (j, 0.0, used + gap, nxb, nyb)])
    count, blocks = best
    if not blocks:
        return NestResult([], "rect", ["The carton does not fit inside the usable sheet area."])

    boxes = []  # (orient_idx, X, Y)
    for (oi, x, y, nx, ny) in blocks:
        _, w, h, _r = orients[oi]
        for ix in range(nx):
            for iy in range(ny):
                boxes.append((oi, x + ix * (w + gap), y + iy * (h + gap)))
    ext_w = max(X + orients[oi][1] for oi, X, Y in boxes)
    ext_h = max(Y + orients[oi][2] for oi, X, Y in boxes)
    ox = ux0 + ((Uw - ext_w) / 2 if opts.center else 0.0)
    oy = uy0 + ((Uh - ext_h) / 2 if opts.center else 0.0)

    plc = []
    cache = {}
    for oi, X, Y in boxes:
        r = orients[oi][3]
        if r not in cache:
            b = rot_geom(sil, r).bounds
            cache[r] = (b[0], b[1])
        mnx, mny = cache[r]
        plc.append(Placement(r, ox + X - mnx, oy + Y - mny))
    return NestResult(plc, "rect")


# --------------------------------------------------------------------------- raster helpers
class Orient:
    """One rotation of the carton, with its rasterised (inflated) mask."""

    def __init__(self, sil, rot, gap, res, ss=3):
        P = rot_geom(sil, rot)
        minx, miny, maxx, maxy = P.bounds
        self.rot, self.minx, self.miny = rot, minx, miny
        P0 = affinity.translate(P, -minx, -miny)
        infl = P0.buffer(gap / 2.0, quad_segs=4) if gap > 0 else P0
        infl = affinity.translate(infl, gap / 2.0, gap / 2.0)
        self.w = max(1, int(math.ceil((maxx - minx + gap) / res - 1e-9)))
        self.h = max(1, int(math.ceil((maxy - miny + gap) / res - 1e-9)))
        self.mask = _rasterize(infl, self.w, self.h, res, ss)


def _rasterize(poly, w, h, res, ss, holes=False):
    W, H = w * ss, h * ss
    im = Image.new("L", (W, H), 0)
    dr = ImageDraw.Draw(im)
    k = ss / res
    geoms = list(poly.geoms) if isinstance(poly, MultiPolygon) else [poly]
    for g in geoms:
        if g.is_empty:
            continue
        pts = [(x * k, H - y * k) for x, y in g.exterior.coords]
        dr.polygon(pts, fill=255, outline=255)
        if holes:
            for r in g.interiors:
                dr.polygon([(x * k, H - y * k) for x, y in r.coords], fill=0, outline=255)
    a = np.asarray(im) > 0
    a = a.reshape(h, ss, w, ss).any(axis=(1, 3))
    return np.ascontiguousarray(a[::-1])


_SFFT = None


def fftconvolve(a, b, mode="full"):
    """FFT convolution (float32 kept) on scipy.fft: same result as scipy.signal.fftconvolve for the 'full' and 'valid' modes used here, without importing
    scipy.signal (~60 MB of memory and ~1.5 s of start-up). scipy.fft is imported on first use."""
    global _SFFT
    if _SFFT is None:
        from scipy import fft as _f
        _SFFT = _f
    f = _SFFT
    s1, s2 = a.shape, b.shape
    shape = (s1[0] + s2[0] - 1, s1[1] + s2[1] - 1)
    fs = [f.next_fast_len(n, True) for n in shape]
    out = f.irfft2(f.rfft2(a, fs) * f.rfft2(b, fs), fs)[: shape[0], : shape[1]]
    if mode == "valid":
        out = out[s2[0] - 1: s1[0], s2[1] - 1: s1[1]]
    return out.copy()


class Free:
    """free[dx,dy] -> True if orientation b placed at offset (dx,dy) from a does not overlap a."""

    def __init__(self, a: Orient, b: Orient, arr=None):
        if arr is None:
            n = fftconvolve(a.mask.astype(np.float32), b.mask[::-1, ::-1].astype(np.float32), mode="full")
            arr = n < 0.5
        self.arr = arr
        self.ny, self.nx = arr.shape
        self.ox, self.oy = b.w - 1, b.h - 1

    def ok(self, dx, dy):
        ix = np.asarray(dx) + self.ox
        iy = np.asarray(dy) + self.oy
        inb = (ix >= 0) & (ix < self.nx) & (iy >= 0) & (iy < self.ny)
        v = self.arr[np.clip(iy, 0, self.ny - 1), np.clip(ix, 0, self.nx - 1)]
        return np.where(inb, v, True)


class Ctx:
    """Rasterised orientations (keys are arbitrary hashables) + lazily computed, LRU-capped no-fit maps."""

    def __init__(self, entries, gap, res, cap_bytes=450e6):
        self.res, self.gap = res, gap
        self.o = {k: Orient(sil, ang, gap, res) for k, (sil, ang) in entries.items()}
        self._free = OrderedDict()
        self._bytes = 0
        self.cap = cap_bytes

    def free(self, ka, kb) -> Free:
        k = (ka, kb)
        f = self._free.get(k)
        if f is not None:
            self._free.move_to_end(k)
            return f
        a, b = self.o[ka], self.o[kb]
        r = self._free.get((kb, ka))
        f = Free(a, b, arr=r.arr[::-1, ::-1]) if r is not None else Free(a, b)  # N_ba(d) = N_ab(-d)
        self._free[k] = f
        self._bytes += f.arr.nbytes
        while self._bytes > self.cap and len(self._free) > 1:
            _, old = self._free.popitem(last=False)
            self._bytes -= old.arr.nbytes
        return f


def _row_free(F: Free, shift, ax, dys):
    """AND over i of F.ok(shift + i*ax, dys[:,None])  -> bool array over dys."""
    lo = int(math.floor((-F.ox - shift) / ax)) - 1
    hi = int(math.ceil((F.nx - F.ox - shift) / ax)) + 1
    i = np.arange(lo, hi + 1)[None, :]
    return F.ok(shift + i * ax, np.asarray(dys)[:, None]).all(axis=1)


# --------------------------------------------------------------------------- lattice search
@dataclass
class Lattice:
    parts: list   # [(rot, ox, oy)]
    ax: int
    cx: int
    cy: int       # basis a = (ax, 0), c = (cx, cy)


def _validate(ctx: Ctx, lat: Lattice) -> bool:
    parts, ax, cx, cy = lat.parts, lat.ax, lat.cx, lat.cy
    if ax < 1 or cy < 1:
        return False
    Hmax = max(ctx.o[r].h for r, _, _ in parts)
    Wmax = max(ctx.o[r].w for r, _, _ in parts)
    for (rp, xp, yp) in parts:
        for (rq, xq, yq) in parts:
            F = ctx.free(rp, rq)
            ddx, ddy = xq - xp, yq - yp
            jlo = int(math.floor((-Hmax - ddy) / cy)) - 1
            jhi = int(math.ceil((Hmax - ddy) / cy)) + 1
            for j in range(jlo, jhi + 1):
                base = ddx + j * cx
                ilo = int(math.floor((-Wmax - base) / ax)) - 1
                ihi = int(math.ceil((Wmax - base) / ax)) + 1
                i = np.arange(ilo, ihi + 1)
                rx = base + i * ax
                ry = ddy + j * cy
                ok = F.ok(rx, ry)
                if rp == rq and xp == xq and yp == yq:
                    ok = ok | ((i == 0) & (j == 0))
                if not ok.all():
                    return False
    return True


def _count(ctx: Ctx, lat: Lattice, sx: int, sy: int, Gw: int, Gh: int) -> int:
    total = 0
    for (r, ox, oy) in lat.parts:
        o = ctx.o[r]
        wmax, hmax = Gw - o.w, Gh - o.h
        if wmax < 0 or hmax < 0:
            continue
        jlo = int(math.ceil((0 - sy - oy) / lat.cy))
        jhi = int(math.floor((hmax - sy - oy) / lat.cy))
        if jhi < jlo:
            continue
        j = np.arange(jlo, jhi + 1)
        x0 = (sx + ox + j * lat.cx) % lat.ax
        total += int(np.maximum(0, (wmax - x0) // lat.ax + 1).sum())
    return total


def _positions(ctx: Ctx, lat: Lattice, sx: int, sy: int, Gw: int, Gh: int):
    out = []
    for (r, ox, oy) in lat.parts:
        o = ctx.o[r]
        wmax, hmax = Gw - o.w, Gh - o.h
        if wmax < 0 or hmax < 0:
            continue
        jlo = int(math.ceil((0 - sy - oy) / lat.cy))
        jhi = int(math.floor((hmax - sy - oy) / lat.cy))
        for j in range(jlo, jhi + 1):
            y = sy + oy + j * lat.cy
            xb = sx + ox + j * lat.cx
            x0 = xb % lat.ax
            for x in range(x0, wmax + 1, lat.ax):
                out.append((r, x, y))
    return out


def _families(rots):
    """Lattice families: single orientations and ordered orientation pairs (deduped by the
    global 180-degree symmetry of a rectangular sheet)."""
    fams = []
    for r in rots:
        if r >= 180 and (r + 180) % 360 in rots:
            continue
        fams.append([r])
    seen = set()
    for a in rots:
        for b in rots:
            if a == b:
                continue
            k = min((a, b), ((a + 180) % 360, (b + 180) % 360))
            if k in seen:
                continue
            seen.add(k)
            fams.append([a, b])
    return fams


def _lattice_candidates(ctx: Ctx, fam, step, ax_hi_scale, deadline):
    """Cheap generation of (unvalidated) lattices for one family: list of (density, Lattice)."""
    out = []
    if len(fam) == 1:
        r = fam[0]
        o = ctx.o[r]
        F = ctx.free(r, r)
        ax_vals = sorted(set(list(range(max(1, step), o.w + 1, step)) + [o.w]))
        dys = np.arange(1, o.h + 1)
        for ax in ax_vals:
            if not _row_ok(F, ax, o.w):
                continue
            for ox in range(0, ax, step):
                if time.time() > deadline:
                    return out
                mask = _row_free(F, ox, ax, dys)
                if mask.any():
                    cy = int(dys[np.argmax(mask)])
                    out.append((1.0 / (ax * cy), Lattice([(r, 0, 0)], ax, ox, cy)))
        return out

    ra, rb = fam
    oa, ob = ctx.o[ra], ctx.o[rb]
    Faa, Fbb = ctx.free(ra, ra), ctx.free(rb, rb)
    Fab, Fba = ctx.free(ra, rb), ctx.free(rb, ra)
    wmax = max(oa.w, ob.w)
    ax_vals = list(range(max(1, step), int(wmax * ax_hi_scale) + 1, step))
    dys = np.arange(0, oa.h + ob.h + 1)
    for ax in ax_vals:
        if not (_row_ok(Faa, ax, oa.w) and _row_ok(Fbb, ax, ob.w)):
            continue
        for ox in range(-(ax // 2), ax - ax // 2, step):
            if time.time() > deadline:
                return out
            m1 = _row_free(Fab, ox, ax, dys)
            if not m1.any():
                continue
            dy1 = int(dys[np.argmax(m1)])
            for cx in {0, (2 * ox) % ax}:
                m2 = _row_free(Fba, cx - ox, ax, dys)
                if not m2.any():
                    continue
                dy2 = int(dys[np.argmax(m2)])
                Ps = np.arange(dy1 + dy2, dy1 + dys[-1] + 1)
                okP = m2[np.clip(Ps - dy1, 0, len(dys) - 1)]
                okP &= _row_free(Faa, cx, ax, Ps) & _row_free(Fbb, cx, ax, Ps)
                if okP.any():
                    P = int(Ps[np.argmax(okP)])
                    out.append((2.0 / (ax * P), Lattice([(ra, 0, 0), (rb, ox, dy1)], ax, cx, P)))
    return out


def _row_ok(F: Free, ax, w):
    """Same-orientation copies at pitch ax along a row never overlap."""
    ks = np.arange(1, int(math.ceil(w / max(ax, 1))) + 2)
    return bool(F.ok(ks * ax, 0).all())


def _best_shift(ctx, lat, Gw, Gh, grid):
    best = (-1, 0, 0)
    for sx in np.unique(np.linspace(0, lat.ax - 1, grid).astype(int)):
        for sy in np.unique(np.linspace(0, lat.cy - 1, grid).astype(int)):
            c = _count(ctx, lat, int(sx), int(sy), Gw, Gh)
            if c > best[0]:
                best = (c, int(sx), int(sy))
    return best


def _params(lat: Lattice):
    p = [lat.ax, lat.cx, lat.cy]
    if len(lat.parts) == 2:
        p += [lat.parts[1][1], lat.parts[1][2]]
    return p


def _from_params(lat: Lattice, p):
    parts = list(lat.parts)
    if len(parts) == 2:
        parts[1] = (parts[1][0], p[3], p[4])
    return Lattice(parts, p[0], p[1], p[2])


def _refine(ctx, lat, Gw, Gh, step, deadline):
    """Coordinate descent on the integer lattice parameters (pixel resolution)."""
    cur = lat
    cur_c = _best_shift(ctx, cur, Gw, Gh, 8)[0]
    for d in sorted({max(1, step // 2), 1}, reverse=True):
        improved = True
        while improved and time.time() < deadline:
            improved = False
            for k in range(len(_params(cur))):
                for delta in (-d, d):
                    p = _params(cur)
                    p[k] += delta
                    cand = _from_params(cur, p)
                    if cand.ax < 1 or cand.cy < 1 or not _validate(ctx, cand):
                        continue
                    c = _best_shift(ctx, cand, Gw, Gh, 8)[0]
                    # prefer more cartons, otherwise a denser cell
                    if c > cur_c or (c == cur_c and cand.ax * cand.cy < cur.ax * cur.cy):
                        cur, cur_c, improved = cand, c, True
    return cur


def lattice_search(ctx: Ctx, rots, Gw, Gh, effort, deadline):
    res = ctx.res
    base_mm = {"quick": 12.0, "fast": 10.0, "normal": 7.0, "thorough": 4.0}[effort]
    keep = {"quick": 20, "fast": 25, "normal": 40, "thorough": 80}[effort]
    step = max(1, int(round(base_mm / res)))
    ax_scale = {"quick": 1.2, "fast": 1.3, "normal": 2.0, "thorough": 2.0}[effort]
    fams = _families(rots)
    per_family = max(5.0, (deadline - time.time()) * 0.6 / max(1, len(fams)))
    valid = []
    for fam in fams:
        if time.time() > deadline:
            break
        cands = _lattice_candidates(ctx, fam, step, ax_scale, min(deadline, time.time() + per_family))
        cands.sort(key=lambda t: -t[0])
        got = tries = 0
        for _, lat in cands:
            if got >= keep or tries > keep * 8 or time.time() > deadline:
                break
            tries += 1
            if _validate(ctx, lat):
                valid.append(lat)
                got += 1
    if not valid:
        return None
    scored = sorted(((_best_shift(ctx, l, Gw, Gh, 3)[0], l) for l in valid),
                    key=lambda t: (-t[0], len(t[1].parts), t[1].ax * t[1].cy))
    best = None
    for c, lat in scored[:8]:
        if time.time() > deadline and best is not None:
            break
        lat2 = _refine(ctx, lat, Gw, Gh, step, deadline)
        cc, sx, sy = _best_shift(ctx, lat2, Gw, Gh, 14)
        key = (cc, -len(lat2.parts))
        if best is None or key > best[0]:
            best = (key, lat2, sx, sy)
    _, lat, sx, sy = best
    return _positions(ctx, lat, sx, sy, Gw, Gh)


# --------------------------------------------------------------------------- greedy fill
def _first_true(m, fx, fy, order):
    v = m[::fy, ::fx]
    flat = (v if order == "y" else v.T).ravel()
    k = int(flat.argmax())
    if not flat[k]:
        return None
    if order == "y":
        r, c = divmod(k, v.shape[1])
    else:
        c, r = divmod(k, v.shape[0])
    iy = r if fy == 1 else m.shape[0] - 1 - r
    ix = c if fx == 1 else m.shape[1] - 1 - c
    return ix, iy, r, c


def greedy_multi(ctx, kd, keys_by_design, weights, caps, Gw, Gh, deadline, rng=None, placed=(),
                 fx=1, fy=1, order="y", ew=0.0, jitter=0.0, max_add=400, obstacle=None):
    """Corner-first greedy on raster feasibility maps.

    kd: orientation key -> design index; keys_by_design[d]: orientations offered for design d;
    weights: target proportions (the design furthest below its share is served first);
    caps: max cartons per design (0 = unlimited).  Returns the list of NEW (key, ix, iy).
    """
    D = len(keys_by_design)
    maps = {}
    for keys in keys_by_design:
        for k in keys:
            o = ctx.o[k]
            if k not in maps and Gw - o.w >= 0 and Gh - o.h >= 0:
                if obstacle is None:
                    maps[k] = np.ones((Gh - o.h + 1, Gw - o.w + 1), bool)
                else:
                    hit = fftconvolve(obstacle.astype(np.float32), o.mask[::-1, ::-1].astype(np.float32), mode="valid")
                    maps[k] = hit < 0.5

    def apply(k_new, x, y):
        nw, nh = ctx.o[k_new].w, ctx.o[k_new].h
        for k, m in maps.items():
            F = ctx.free(k_new, k)
            on = ctx.o[k]
            qx0, qx1 = max(0, x - on.w + 1), min(m.shape[1] - 1, x + nw - 1)
            qy0, qy1 = max(0, y - on.h + 1), min(m.shape[0] - 1, y + nh - 1)
            if qx1 < qx0 or qy1 < qy0:
                continue
            dx = np.arange(qx0, qx1 + 1) - x + F.ox
            dy = np.arange(qy0, qy1 + 1) - y + F.oy
            m[qy0:qy1 + 1, qx0:qx1 + 1] &= F.arr[np.ix_(dy, dx)]

    counts = [0] * D
    for (k, x, y) in placed:
        apply(k, x, y)
        counts[kd[k]] += 1
    added = []
    for _ in range(max_add):
        if time.time() > deadline:
            break
        todo = [d for d in range(D) if not caps[d] or counts[d] < caps[d]]
        if not todo:
            break
        todo.sort(key=lambda d: counts[d] / weights[d] + (rng.random() * jitter if rng else 0.0))
        pick = None
        for d in todo:
            best = None
            for k in keys_by_design[d]:
                m = maps.get(k)
                if m is None:
                    continue
                t = _first_true(m, fx, fy, order)
                if t is None:
                    continue
                ix, iy, r, c = t
                o = ctx.o[k]
                score = (r + ew * o.h, c) if order == "y" else (c + ew * o.w, r)
                if best is None or score < best[0]:
                    best = (score, k, ix, iy)
            if best:
                pick = (d, best)
                break
        if pick is None:
            break
        d, (_, k, ix, iy) = pick
        added.append((k, ix, iy))
        counts[d] += 1
        apply(k, ix, iy)
    return added


def greedy_fill(ctx: Ctx, placed, rots, Gw, Gh, deadline, order="y", max_add=300):
    """Single-design wrapper used to fill what a lattice leaves free."""
    return greedy_multi(ctx, {r: 0 for r in rots}, [list(rots)], [1.0], [0], Gw, Gh, deadline,
                        placed=placed, order=order, max_add=max_add)


# --------------------------------------------------------------------------- shape nesting driver
_FRAME_POOL = None


def _frame_pool():
    """Lazy, process-wide thread pool used to search both sheet-frame orientations of shape_nest
    at once. Threads (not processes) are used deliberately: the heavy per-call work is FFT
    convolution and PIL rasterisation, both of which run in C and release the GIL, so two
    concurrent frame searches make real use of a second CPU core without any of the pickling /
    fork-safety hazards a process pool would add inside a multi-threaded web server. Each frame
    search only reads its inputs (sil, opts, ...) and builds its own independent Ctx, so no
    locking is needed between the two threads."""
    global _FRAME_POOL
    if _FRAME_POOL is None:
        _FRAME_POOL = ThreadPoolExecutor(max_workers=2, thread_name_prefix="nest-frame")
    return _FRAME_POOL


def _is_ortho(r):
    return _isq(r)


def _shape_nest_frame(sil, Uw, Uh, rots, opts, res, deadline):
    """Nest one design in a frame whose usable size is (Uw, Uh). Returns [(rot, tx, ty)] in `sil` coordinates."""
    gap = opts.gap
    Gw = int(math.floor((Uw + gap) / res + 1e-9))
    Gh = int(math.floor((Uh + gap) / res + 1e-9))
    ctx = Ctx({r: (sil, r) for r in rots}, gap, res)
    ortho = [r for r in rots if _is_ortho(r)]
    t_start = time.time()
    cands = []
    if ortho:
        lat = lattice_search(ctx, ortho, Gw, Gh, opts.effort, t_start + (deadline - t_start) * 0.7) or []
        cands.append(lat + greedy_fill(ctx, lat, rots, Gw, Gh, deadline + 10))
    subsets = [list(rots)]
    if ortho and len(ortho) != len(rots):
        subsets.append(ortho)
    for sub in ([0, 180], [90, 270], [0], [90]):
        if all(r in rots for r in sub) and sub not in subsets:
            subsets.append(sub)
    kd = {r: 0 for r in rots}
    for sub in subsets:
        for fx in (1, -1):
            if time.time() > deadline and cands:
                break
            cands.append(greedy_multi(ctx, kd, [sub], [1.0], [0], Gw, Gh, deadline + 10, fx=fx))
    allp = max(cands, key=lambda c: (len(c), -sum(1 for r, _, _ in c if not _is_ortho(r))))
    return [(r, ix * res - ctx.o[r].minx, iy * res - ctx.o[r].miny) for r, ix, iy in allp]


def shape_nest(sil, spec: SheetSpec, opts: NestOptions, rots):
    ux0, uy0, ux1, uy1 = spec.usable()
    Uw, Uh = ux1 - ux0, uy1 - uy0
    minx, miny, maxx, maxy = sil.bounds
    res = opts.resolution or (0.5 if max(maxx - minx, maxy - miny) <= 400 else 1.0)
    if len(rots) > 4:
        res = max(res, 0.75)
    budget = {"quick": 3.0, "fast": 8.0, "normal": 20.0, "thorough": 60.0}[opts.effort]
    t0 = time.time()
    # frame 1: rotate the problem 90 deg so lattice "rows" run along the sheet height
    sil1 = rot_geom(sil, 90)
    # Both frames get the FULL budget (not budget/2 each) and run on separate threads, so the
    # second CPU core is spent on search depth instead of sitting idle; wall-clock time stays
    # close to `budget`, same as before. Falls back to the old sequential half-budget split if a
    # thread pool genuinely can't be used (defensive; ThreadPoolExecutor essentially never raises
    # here, but a nesting request should never hard-fail because of this optimisation).
    deadline = t0 + budget
    try:
        exe = _frame_pool()
        fut0 = exe.submit(_shape_nest_frame, sil, Uw, Uh, rots, opts, res, deadline)
        fut1 = exe.submit(_shape_nest_frame, sil1, Uh, Uw, rots, opts, res, deadline)
        p0, p1 = fut0.result(), fut1.result()
    except Exception:
        p0 = _shape_nest_frame(sil, Uw, Uh, rots, opts, res, t0 + budget / 2)
        p1 = _shape_nest_frame(sil1, Uh, Uw, rots, opts, res, time.time() + budget / 2)
    res0 = [Placement(r, ux0 + tx, uy0 + ty) for r, tx, ty in p0]
    res1 = [Placement(r, ux0 + ty, uy0 + (Uh - tx)) for r, tx, ty in p1]
    return NestResult(res0 if len(res0) >= len(res1) else res1, "shape")


# --------------------------------------------------------------------------- verification
def _polys(sils, placements):
    return [affinity.translate(rot_geom(sils[p.design], p.rot), p.tx, p.ty) for p in placements]


def verify(sils, placements, spec: SheetSpec, gap, tol=0.02, blocked=None, clear=0.0):
    """Exact-geometry check: inside usable area, spacing >= gap. Returns (ok, min_gap, issues)."""
    ux0, uy0, ux1, uy1 = spec.usable()
    polys = _polys(sils, placements)
    issues = []
    for k, g in enumerate(polys):
        b = g.bounds
        if b[0] < ux0 - tol or b[1] < uy0 - tol or b[2] > ux1 + tol or b[3] > uy1 + tol:
            issues.append(f"Carton {k + 1} is outside the usable area.")
    if blocked:
        B = unary_union(blocked)
        for k, g in enumerate(polys):
            if g.distance(B) < max(clear, 0) - tol or g.intersects(B):
                issues.append(f"Carton {k + 1} touches a blocked zone.")
    min_gap = float("inf")
    if len(polys) > 1:
        tree = STRtree(polys)
        reach = max(gap, 0) + 1.0
        for i, g in enumerate(polys):
            for j in tree.query(g.buffer(reach)):
                if j <= i:
                    continue
                d = g.distance(polys[j])
                min_gap = min(min_gap, d)
                if d < gap - tol:
                    issues.append(f"Cartons {i + 1} and {j + 1} are {d:.2f} mm apart (< {gap} mm).")
    return (not issues), (None if min_gap == float("inf") else min_gap), issues


def repair(sils, placements, spec: SheetSpec, gap, tol=0.02, blocked=None, clear=0.0):
    """Drop any carton that breaks the rules (should not happen; safety net)."""
    ux0, uy0, ux1, uy1 = spec.usable()
    polys = _polys(sils, placements)
    keep = [True] * len(polys)
    B = unary_union(blocked) if blocked else None
    for i, g in enumerate(polys):
        b = g.bounds
        if b[0] < ux0 - tol or b[1] < uy0 - tol or b[2] > ux1 + tol or b[3] > uy1 + tol:
            keep[i] = False
        elif B is not None and (g.intersects(B) or g.distance(B) < clear - tol):
            keep[i] = False
    if len(polys) > 1:
        tree = STRtree(polys)
        for i, g in enumerate(polys):
            if not keep[i]:
                continue
            for j in tree.query(g.buffer(max(gap, 0) + 1.0)):
                if j > i and keep[j] and g.distance(polys[j]) < gap - tol:
                    keep[j] = False
    return [p for p, k in zip(placements, keep) if k]


def center_layout(sils, placements, spec: SheetSpec):
    if not placements:
        return placements
    bs = [g.bounds for g in _polys(sils, placements)]
    x0, y0 = min(b[0] for b in bs), min(b[1] for b in bs)
    x1, y1 = max(b[2] for b in bs), max(b[3] for b in bs)
    ux0, uy0, ux1, uy1 = spec.usable()
    dx = ux0 + ((ux1 - ux0) - (x1 - x0)) / 2 - x0
    dy = uy0 + ((uy1 - uy0) - (y1 - y0)) / 2 - y0
    return [Placement(p.rot, p.tx + dx, p.ty + dy, p.design) for p in placements]


# --------------------------------------------------------------------------- single design
def _nest_single(part: Part, spec, opts, notes):
    sil, rots = part.sil, part.rots(opts)
    cand = {"rect": rect_nest(sil, spec, opts, rots)}
    if opts.mode in ("shape", "auto"):
        ux0, uy0, ux1, uy1 = spec.usable()
        upper = int(((ux1 - ux0) * (uy1 - uy0)) // max(sil.area, 1e-9))  # pure area bound
        n_rect = len(cand["rect"].placements)
        if n_rect >= upper and n_rect > 0:
            notes.append("The rectangular layout already reaches the maximum possible for this sheet.")
        elif upper > 0:
            cand["shape"] = shape_nest(sil, spec, opts, rots)
    valid = {}
    for name, r in cand.items():
        r.placements = repair([sil], r.placements, spec, opts.gap)
        valid[name] = r
    counts = {k: len(v.placements) for k, v in valid.items()}
    if opts.mode == "auto":
        pick = max(valid, key=lambda k: (counts[k], k == "rect"))
        if len(counts) > 1:
            notes.append("Compared methods: " + ", ".join(f"{k} = {v}" for k, v in counts.items()))
    else:
        pick = opts.mode if opts.mode in valid else next(iter(valid))
        if pick == "shape" and counts.get("rect", 0) > counts["shape"]:
            notes.append(f"A rectangular layout would fit {counts['rect']} cartons (true-shape found {counts['shape']}).")
    return valid[pick]


# --------------------------------------------------------------------------- several designs
def _nest_multi(parts, spec, opts, notes):
    ux0, uy0, ux1, uy1 = spec.usable()
    Uw, Uh = ux1 - ux0, uy1 - uy0
    D, gap = len(parts), opts.gap
    rect = opts.mode == "rect"
    pack = [box(*p.sil.bounds) if rect else p.sil for p in parts]
    angles = []
    for p in parts:
        a = p.rots(opts)
        angles.append([x for x in a if _is_ortho(x)] if rect else a)
    maxdim = max(max(b[2] - b[0], b[3] - b[1]) for b in (s.bounds for s in pack))
    res = opts.resolution or max(0.5, math.ceil(maxdim / 360 / 0.25) * 0.25)
    if any(len(a) > 4 for a in angles):
        res = max(res, 0.75)
    Gw = int(math.floor((Uw + gap) / res + 1e-9))
    Gh = int(math.floor((Uh + gap) / res + 1e-9))
    entries = {(d, a): (pack[d], a) for d in range(D) for a in angles[d]}
    ctx = Ctx(entries, gap, res)
    obs = None
    if opts.blocked:
        B = unary_union(opts.blocked)
        infl = max(0.0, opts.blocked_clear - gap / 2.0)
        if infl > 0:
            B = B.buffer(infl)
        B = affinity.translate(B, -(ux0 - gap / 2.0), -(uy0 - gap / 2.0))
        obs = _rasterize(B, Gw, Gh, res, 3, holes=True)
    kd = {k: k[0] for k in entries}
    ortho = [[a for a in angles[d] if _is_ortho(a)] for d in range(D)]
    qs = [p.quantity for p in parts]
    have_q = all(q > 0 for q in qs)
    weights = [q / sum(qs) for q in qs] if have_q else [1.0 / D] * D
    caps = [p.max_up for p in parts]
    areas = [(p.net_area or p.sil.area) for p in parts]
    budget = {"quick": 3.0, "fast": 8.0, "normal": 20.0, "thorough": 60.0}[opts.effort]
    deadline = time.time() + budget
    rng = random.Random(20240601)

    def score(placed):
        cnt = [0] * D
        for (d, _a), _x, _y in placed:
            cnt[d] += 1
        area = sum(c * a for c, a in zip(cnt, areas))
        present = all(c > 0 for c in cnt)
        tilt = sum(1 for (d, a), _x, _y in placed if not _is_ortho(a))
        if have_q:
            sheets = max((math.ceil(q / c) if c else 10 ** 9) for q, c in zip(qs, cnt))
            return (present, -sheets, area, -tilt)
        return (present, 0, area, -tilt)

    def restart(ctx_, rng_, max_runs):
        """One random-restart search loop (`run==0` is always the deterministic, all-orthogonal
        baseline). Only touches its own ctx_/rng_, so two of these can run concurrently on
        separate threads, each with a private Ctx, with no shared mutable state."""
        best_, run_ = None, 0
        while run_ < max_runs and (run_ == 0 or time.time() < deadline):
            if run_ == 0:
                sub = [[(d, a) for a in (ortho[d] or angles[d])] for d in range(D)]
                fx, order, ew, jit = 1, "y", 0.0, 0.0
            else:
                sub = []
                for d in range(D):
                    base = ortho[d] or angles[d]
                    tilt = [a for a in angles[d] if a not in base]
                    extra = rng_.sample(tilt, min(len(tilt), rng_.choice([0, 2, 3, 4]))) if tilt else []
                    sub.append([(d, a) for a in base + extra])
                fx, order = rng_.choice([1, -1]), rng_.choice(["y", "x"])
                ew, jit = rng_.choice([0.0, 0.5, 1.0]), rng_.choice([0.0, 0.3, 1.0])
            placed_ = greedy_multi(ctx_, kd, sub, weights, caps, Gw, Gh, deadline + 15, rng_, fx=fx, order=order, ew=ew, jitter=jit, obstacle=obs)
            sc = score(placed_)
            if best_ is None or sc > best_[0]:
                best_ = (sc, placed_)
            run_ += 1
        return best_, run_

    # Two independent random-restart searches (each with its own Ctx, so their per-instance Free
    # LRU caches never race) run concurrently on two threads against the same wall-clock deadline,
    # trying roughly twice as many candidate layouts in the same time instead of 120 run serially
    # on one core while the other sits idle.
    try:
        exe = _frame_pool()
        ctx_b = Ctx(entries, gap, res)
        fut_a = exe.submit(restart, ctx, random.Random(20240601), 60)
        fut_b = exe.submit(restart, ctx_b, random.Random(20240602), 60)
        best, run = fut_a.result()
        best_b, run_b = fut_b.result()
        run += run_b
        if best_b is not None and (best is None or best_b[0] > best[0]):
            best = best_b
    except Exception:
        best, run = restart(ctx, rng, 120)
    placed = best[1] if best else []
    plc = []
    for (d, a), ix, iy in placed:
        o = ctx.o[(d, a)]
        plc.append(Placement(a, ux0 + ix * res - o.minx, uy0 + iy * res - o.miny, d))
    if D > 1 and best and not best[0][0]:
        notes.append("Not every design fits on the sheet together; check sizes and margins.")
    return NestResult(plc, "rect" if rect else "shape", [f"Tried {run} layouts."])


# --------------------------------------------------------------------------- top level
def nest(parts, spec: SheetSpec, opts: NestOptions) -> NestResult:
    t0 = time.time()
    sils = [p.sil for p in parts]
    notes = []
    res = _nest_single(parts[0], spec, opts, notes) if (len(parts) == 1 and not opts.blocked) else _nest_multi(parts, spec, opts, notes)
    pl = repair(sils, res.placements, spec, opts.gap, blocked=opts.blocked, clear=opts.blocked_clear)
    if len(parts) == 1 and parts[0].max_up and len(pl) > parts[0].max_up:
        pl = pl[:parts[0].max_up]
        notes.append(f"Limited to {parts[0].max_up} cartons per sheet as requested.")
    if opts.center and not opts.blocked:
        pl = center_layout(sils, pl, spec)
    res.placements = pl
    res.notes = notes + res.notes
    res.seconds = time.time() - t0
    return res
