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
import time
from dataclasses import dataclass, field

import numpy as np
from PIL import Image, ImageDraw
from scipy.signal import fftconvolve
from shapely import affinity
from shapely.geometry import MultiPolygon, Polygon
from shapely.strtree import STRtree

# 2D affine matrices [a, b, d, e] for x' = a x + b y ; y' = d x + e y
ROT = {0: (1, 0, 0, 1), 90: (0, -1, 1, 0), 180: (-1, 0, 0, -1), 270: (0, 1, -1, 0)}


def rot_geom(g, r):
    a, b, d, e = ROT[r]
    return affinity.affine_transform(g, [a, b, d, e, 0, 0])


def rot_pts(pts, r):
    a, b, d, e = ROT[r]
    pts = np.asarray(pts)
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
    carton_grain: str = "any"  # x | y | any   (direction required on the dieline, as drawn)
    mode: str = "auto"         # auto | rect | shape
    effort: str = "normal"     # fast | normal | thorough
    center: bool = True
    resolution: float = 0.0    # raster mm (0 = automatic)


@dataclass
class Placement:
    rot: int
    tx: float
    ty: float


@dataclass
class NestResult:
    placements: list
    method: str
    notes: list = field(default_factory=list)
    seconds: float = 0.0


def allowed_rotations(opts: NestOptions):
    sg, cg = opts.sheet_grain, opts.carton_grain
    if sg == "any" or cg == "any":
        return [0, 90, 180, 270]
    # carton x-axis along sheet width when (sg=w, cg=x) or (sg=h, cg=y)
    same = (sg == "w" and cg == "x") or (sg == "h" and cg == "y")
    return [0, 180] if same else [90, 270]


# --------------------------------------------------------------------------- rectangular
def _grid_n(length, size, gap):
    if size > length + 1e-9:
        return 0
    return int(math.floor((length + gap) / (size + gap) + 1e-9))


def rect_nest(sil, spec: SheetSpec, opts: NestOptions, rots):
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


def _rasterize(poly, w, h, res, ss):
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
    a = np.asarray(im) > 0
    a = a.reshape(h, ss, w, ss).any(axis=(1, 3))
    return np.ascontiguousarray(a[::-1])


class Free:
    """free[dx,dy] -> True if orientation b placed at offset (dx,dy) from a does not overlap a."""

    def __init__(self, a: Orient, b: Orient):
        n = fftconvolve(a.mask.astype(np.float32), b.mask[::-1, ::-1].astype(np.float32), mode="full")
        self.arr = n < 0.5
        self.ny, self.nx = self.arr.shape
        self.ox, self.oy = b.w - 1, b.h - 1

    def ok(self, dx, dy):
        ix = np.asarray(dx) + self.ox
        iy = np.asarray(dy) + self.oy
        inb = (ix >= 0) & (ix < self.nx) & (iy >= 0) & (iy < self.ny)
        v = self.arr[np.clip(iy, 0, self.ny - 1), np.clip(ix, 0, self.nx - 1)]
        return np.where(inb, v, True)


class Ctx:
    def __init__(self, sil, rots, gap, res):
        self.res, self.gap = res, gap
        self.o = {r: Orient(sil, r, gap, res) for r in rots}
        self._free = {}

    def free(self, ra, rb) -> Free:
        k = (ra, rb)
        if k not in self._free:
            self._free[k] = Free(self.o[ra], self.o[rb])
        return self._free[k]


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
    base_mm = {"fast": 10.0, "normal": 7.0, "thorough": 4.0}[effort]
    keep = {"fast": 25, "normal": 40, "thorough": 80}[effort]
    step = max(1, int(round(base_mm / res)))
    ax_scale = {"fast": 1.3, "normal": 2.0, "thorough": 2.0}[effort]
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
def greedy_fill(ctx: Ctx, placed, rots, Gw, Gh, deadline, order="y", max_add=300):
    """Bottom-left greedy: repeatedly place a carton at the first feasible raster position."""
    maps = {}
    for r in rots:
        o = ctx.o[r]
        if Gw - o.w >= 0 and Gh - o.h >= 0:
            maps[r] = np.ones((Gh - o.h + 1, Gw - o.w + 1), bool)

    def apply(r_new, x, y):
        for r, m in maps.items():
            F = ctx.free(r_new, r)
            on = ctx.o[r]
            nw, nh = ctx.o[r_new].w, ctx.o[r_new].h
            qx0, qx1 = max(0, x - on.w + 1), min(m.shape[1] - 1, x + nw - 1)
            qy0, qy1 = max(0, y - on.h + 1), min(m.shape[0] - 1, y + nh - 1)
            if qx1 < qx0 or qy1 < qy0:
                continue
            dx = np.arange(qx0, qx1 + 1) - x + F.ox
            dy = np.arange(qy0, qy1 + 1) - y + F.oy
            m[qy0:qy1 + 1, qx0:qx1 + 1] &= F.arr[np.ix_(dy, dx)]

    for (r, x, y) in placed:
        if r in maps or True:
            apply(r, x, y)
    added = []
    for _ in range(max_add):
        if time.time() > deadline:
            break
        best = None
        for r, m in maps.items():
            flat = (m if order == "y" else m.T).ravel()
            k = int(flat.argmax())
            if not flat[k]:
                continue
            if order == "y":
                iy, ix = divmod(k, m.shape[1])
                key = (iy, ix)
            else:
                ix, iy = divmod(k, m.shape[0])
                key = (ix, iy)
            if best is None or key < best[0]:
                best = (key, r, ix, iy)
        if best is None:
            break
        _, r, ix, iy = best
        added.append((r, ix, iy))
        apply(r, ix, iy)
    return added


# --------------------------------------------------------------------------- shape nesting driver
def _shape_nest_frame(sil, Uw, Uh, rots, opts, res, deadline):
    """Nest in a frame whose usable size is (Uw, Uh). Returns [(rot, tx, ty)] in `sil` coordinates."""
    gap = opts.gap
    Gw = int(math.floor((Uw + gap) / res + 1e-9))
    Gh = int(math.floor((Uh + gap) / res + 1e-9))
    ctx = Ctx(sil, rots, gap, res)
    t_start = time.time()
    lat_deadline = t_start + (deadline - t_start) * 0.8
    cands = []
    lat = lattice_search(ctx, rots, Gw, Gh, opts.effort, lat_deadline) or []
    cands.append(lat + greedy_fill(ctx, lat, rots, Gw, Gh, deadline + 10))
    # pure greedy runs with different orientation subsets
    subsets = [list(rots)]
    for sub in ([0, 180], [90, 270], [0], [90]):
        if all(r in rots for r in sub) and sub != list(rots):
            subsets.append(sub)
    for sub in subsets:
        if time.time() > deadline and len(cands) > 1:
            break
        cands.append(greedy_fill(ctx, [], sub, Gw, Gh, deadline + 10))
    allp = max(cands, key=len)
    out = []
    for r, ix, iy in allp:
        o = ctx.o[r]
        out.append((r, ix * res - o.minx, iy * res - o.miny))
    return out


def shape_nest(sil, spec: SheetSpec, opts: NestOptions, rots):
    ux0, uy0, ux1, uy1 = spec.usable()
    Uw, Uh = ux1 - ux0, uy1 - uy0
    minx, miny, maxx, maxy = sil.bounds
    res = opts.resolution or (0.5 if max(maxx - minx, maxy - miny) <= 400 else 1.0)
    budget = {"fast": 8.0, "normal": 20.0, "thorough": 60.0}[opts.effort]
    t0 = time.time()

    # frame 0: rows run along the sheet width
    p0 = _shape_nest_frame(sil, Uw, Uh, rots, opts, res, t0 + budget / 2)
    res0 = [Placement(r, ux0 + tx, uy0 + ty) for r, tx, ty in p0]

    # frame 1: rotate the problem 90 deg so lattice "rows" run along the sheet height
    sil1 = rot_geom(sil, 90)
    p1 = _shape_nest_frame(sil1, Uh, Uw, rots, opts, res, time.time() + budget / 2)
    # frame coords -> sheet:  p = R(r) d + (ty', Uh - tx')  (derivation in module notes)
    res1 = [Placement(r, ux0 + ty, uy0 + (Uh - tx)) for r, tx, ty in p1]
    best = res0 if len(res0) >= len(res1) else res1
    return NestResult(best, "shape")


# --------------------------------------------------------------------------- verification
def verify(sil, placements, spec: SheetSpec, gap, tol=0.02):
    """Exact-geometry check: inside usable area, spacing >= gap. Returns (ok, min_gap, issues)."""
    ux0, uy0, ux1, uy1 = spec.usable()
    polys = []
    issues = []
    for k, p in enumerate(placements):
        g = affinity.translate(rot_geom(sil, p.rot), p.tx, p.ty)
        polys.append(g)
        b = g.bounds
        if b[0] < ux0 - tol or b[1] < uy0 - tol or b[2] > ux1 + tol or b[3] > uy1 + tol:
            issues.append(f"Carton {k + 1} is outside the usable area.")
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


# --------------------------------------------------------------------------- top level
def nest(sil, spec: SheetSpec, opts: NestOptions) -> NestResult:
    t0 = time.time()
    rots = allowed_rotations(opts)
    notes = []
    cand = {}
    cand["rect"] = rect_nest(sil, spec, opts, rots)
    if opts.mode in ("shape", "auto"):
        ux0, uy0, ux1, uy1 = spec.usable()
        upper = int(((ux1 - ux0) * (uy1 - uy0)) // max(sil.area, 1e-9))  # pure area bound
        n_rect = len(cand["rect"].placements)
        if n_rect >= upper and n_rect > 0:
            notes.append("The rectangular layout already reaches the maximum possible for this sheet.")
        else:
            if upper > 0:
                cand["shape"] = shape_nest(sil, spec, opts, rots)
    valid = {}
    for name, r in cand.items():
        ok, mg, issues = verify(sil, r.placements, spec, opts.gap)
        if ok:
            valid[name] = r
        else:
            notes.append(f"The {name} layout failed verification and was discarded: " + "; ".join(issues[:3]))
    if not valid:
        return NestResult([], "none", notes + ["No valid layout found."], time.time() - t0)
    counts = {k: len(v.placements) for k, v in valid.items()}
    if opts.mode == "auto":
        pick = max(valid, key=lambda k: (counts[k], k == "rect"))
        if len(counts) > 1:
            notes.append("Compared methods: " + ", ".join(f"{k} = {v}" for k, v in counts.items()))
    else:
        pick = opts.mode if opts.mode in valid else next(iter(valid))
        if pick == "shape" and counts.get("rect", 0) > counts["shape"]:
            notes.append(f"A rectangular layout would fit {counts['rect']} cartons (true-shape found {counts['shape']}).")
    best = valid[pick]
    best.notes = notes + best.notes
    best.seconds = time.time() - t0
    return best
