"""CAM: toolpaths and G-code (GRBL dialect) from a nesting layout, for a router (2.5D profile cutting) or a diode/CO2 laser.

The designer prepares the job; the manufacturer loads it, reviews it against THEIR machine profile and verifies before running it, so every
number that depends on the machine (tool, feeds, power, bed) lives in `CamProfile` and every risk found is reported in `checks`.

Operation order: 1) scores / creases / perforations, 2) inner cuts (holes), 3) outer cuts; each phase nearest-neighbour ordered.
Router: tool-radius compensation (outer paths outside, holes inside), several depth passes, holding tabs on outer contours.
Laser: optional kerf compensation, multi-pass cut, separate power/speed for cut, score and perforation, air assist.
"""
from __future__ import annotations

import math
from typing import Literal

import numpy as np
from pydantic import BaseModel, Field
from shapely.geometry import LineString, Point, Polygon

from .exporters import transform


class CamProfile(BaseModel):
    machine: Literal["router", "laser"] = "router"
    bed_w: float = Field(400, gt=10, le=5000)
    bed_h: float = Field(400, gt=10, le=5000)
    z_safe: float = Field(5.0, ge=1, le=100)
    rapid: float = Field(3000, gt=100, le=30000)           # mm/min, used for time estimates only
    # router
    tool_dia: float = Field(3.175, gt=0.1, le=30)
    depth_total: float = Field(3.2, gt=0, le=60)            # material thickness + small overcut
    pass_depth: float = Field(1.0, gt=0.05, le=30)
    feed: float = Field(800, gt=10, le=20000)
    plunge: float = Field(250, gt=5, le=5000)
    rpm: int = Field(12000, ge=1000, le=60000)
    crease_depth: float = Field(0.5, gt=0, le=30)           # scores / creases / perforation dashes
    tabs: bool = True
    tab_count: int = Field(4, ge=1, le=12)
    tab_w: float = Field(4.0, gt=0.5, le=30)
    tab_h: float = Field(1.0, gt=0.2, le=20)
    # laser
    laser_smax: int = Field(1000, ge=1, le=100000)          # GRBL $30
    cut_power: float = Field(100, ge=1, le=100)
    cut_speed: float = Field(300, gt=1, le=30000)
    cut_passes: int = Field(1, ge=1, le=20)
    score_power: float = Field(20, ge=1, le=100)
    score_speed: float = Field(1500, gt=1, le=30000)
    kerf: float = Field(0.15, ge=0, le=3)
    air: bool = True
    # both
    perf_dash: float = Field(3.0, gt=0.2, le=50)
    perf_gap: float = Field(2.0, gt=0.2, le=50)
    use_crease: bool = True
    lang: Literal["es", "en"] = "es"


def _paths(L):
    """Per placement: closed cut rings, open cut lines, score lines, perforation lines (sheet coordinates, mm)."""
    parts = []
    for i, pl in enumerate(L.placements):
        cuts, opens, scores, perfs = [], [], [], []
        for pts, closed, role in L.designs[pl.design].paths:
            q = transform(pts, pl)
            if len(q) < 2:
                continue
            if role == "cut":
                (cuts if closed or np.allclose(q[0], q[-1]) else opens).append(q)
            elif role == "crease":
                scores.append(q)
            elif role == "perf":
                perfs.append(q)
        parts.append({"i": i, "label": L.label(i, 1 + sum(1 for p in L.placements[:i] if p.design == pl.design)), "cuts": cuts, "opens": opens, "scores": scores, "perfs": perfs})
    return parts


def _ring(poly):
    return np.array(poly.exterior.coords)


def _dash(pts, dash, gap):
    ls = LineString(pts); out, s, L = [], 0.0, ls.length
    while s < L:
        e = min(s + dash, L); seg = [ls.interpolate(s).coords[0]]
        seg += [c for c in ls.coords if s < ls.project(Point(c)) < e]
        seg.append(ls.interpolate(e).coords[0])
        if len(seg) >= 2:
            out.append(np.array(seg))
        s = e + gap
    return out


def _nn_order(items, start=(0.0, 0.0)):
    """Nearest-neighbour ordering of polylines (open ones may be reversed); returns the ordered list."""
    left, out, cur = list(items), [], np.array(start, float)
    while left:
        best, bi, brev = 1e18, 0, False
        for k, p in enumerate(left):
            d0, d1 = float(np.hypot(*(p[0][:2] - cur))), float(np.hypot(*(p[-1][:2] - cur)))
            if d0 < best:
                best, bi, brev = d0, k, False
            if d1 < best and not np.allclose(p[0], p[-1]):
                best, bi, brev = d1, k, True
        p = left.pop(bi)
        if brev:
            p = p[::-1]
        out.append(p); cur = p[-1][:2]
    return out


def _rotate_ring(ring, cur):
    """Start a closed ring at the vertex nearest to the current position."""
    r = ring[:-1] if np.allclose(ring[0], ring[-1]) else ring
    k = int(np.argmin(np.hypot(r[:, 0] - cur[0], r[:, 1] - cur[1])))
    r = np.vstack([r[k:], r[:k]])
    return np.vstack([r, r[:1]])


def _tab_spans(length, n, w):
    n = max(1, min(n, int(length // (w * 4)) or 1))
    return [((i + 0.5) * length / n - w / 2, (i + 0.5) * length / n + w / 2) for i in range(n)]


def _fmt(v):
    s = f"{v:.3f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def job_from_layout(L) -> dict:
    """Neutral, self-contained cutting job: sheet size + every part's paths in sheet coordinates (mm). It no longer
    needs the dieline or the layout, so it can be saved, sent to a manufacturer and re-processed with their machine profile."""
    names = " + ".join(d.name for d in L.designs)[:60]
    parts = [{"label": p["label"], **{k: [np.round(np.asarray(q), 3).tolist() for q in p[k]] for k in ("cuts", "opens", "scores", "perfs")}} for p in _paths(L)]
    return {"name": names, "sheet": {"w": float(L.spec.width), "h": float(L.spec.height)}, "parts": parts}


def _norm_job(job: dict) -> dict:
    parts = []
    for p in job.get("parts", []):
        parts.append({"label": str(p.get("label", ""))[:20], **{k: [np.asarray(q, float) for q in p.get(k, []) if len(q) >= 2] for k in ("cuts", "opens", "scores", "perfs")}})
    sh = job.get("sheet", {})
    return {"name": str(job.get("name", "job"))[:60], "w": float(sh.get("w", 0)), "h": float(sh.get("h", 0)), "parts": parts}


def build(L, prof: CamProfile) -> dict:
    return build_job(job_from_layout(L), prof)


def build_job(job: dict, prof: CamProfile) -> dict:
    J = _norm_job(job)
    parts = J["parts"]
    checks, lines = [], []
    r = prof.tool_dia / 2 if prof.machine == "router" else prof.kerf / 2
    outer_polys, tool_outer, tool_holes, opens = [], [], [], []
    bad_holes, corner_loss, short_tabs = [], 0.0, 0
    for p in parts:
        rings = [Polygon(c) for c in p["cuts"] if len(c) >= 4]
        rings = [g for g in rings if g.is_valid and g.area > 1e-6] or [g.buffer(0) for g in rings if g.buffer(0).area > 1e-6]
        rings.sort(key=lambda g: -g.area)
        if not rings:
            continue
        outer = rings[0]; outer_polys.append((p["label"], outer))
        holes = [g for g in rings[1:] if outer.contains(g.representative_point())]
        extra = [g for g in rings[1:] if g not in holes]            # separate closed cut contours (treated as outers)
        for g in [outer] + extra:
            t = g.buffer(r, join_style=1, resolution=8) if r > 0 else g
            if not t.is_empty:
                tool_outer.append((p["label"], np.array(t.exterior.coords), t))
        for h in holes:
            if prof.machine == "router":
                t = h.buffer(-r, join_style=1, resolution=8)
                if t.is_empty or t.geom_type != "Polygon":
                    bad_holes.append((p["label"], round(2 * math.sqrt(h.area / math.pi), 2))); continue
                corner_loss += h.area - t.buffer(r, join_style=1).area
            else:
                t = h.buffer(-r, join_style=1, resolution=8) if r > 0 else h
                if t.is_empty or t.geom_type != "Polygon":
                    t = h
            tool_holes.append((p["label"], np.array(t.exterior.coords), t))
        for o in p["opens"]:
            opens.append((p["label"], o))
    score_lines = []
    if prof.use_crease:
        for p in parts:
            score_lines += [("score", q) for q in p["scores"]]
            for q in p["perfs"]:
                score_lines += [("perf", d) for d in _dash(q, prof.perf_dash, prof.perf_gap)]

    # ---------------- emit
    out, rap_len, feed_time = [], 0.0, 0.0
    cur = np.array([0.0, 0.0]); z_now = prof.z_safe
    cut_len = score_len = 0.0; n_tabs = n_passes = 0
    xs, ys = [], []

    def track(pt):
        xs.append(pt[0]); ys.append(pt[1])

    def G(s):
        out.append(s)

    def rapid_to(x, y):
        nonlocal cur, rap_len
        rap_len += float(np.hypot(x - cur[0], y - cur[1])); G(f"G0 X{_fmt(x)} Y{_fmt(y)}"); cur = np.array([x, y]); track((x, y))

    title = J["name"]
    G(f"(NestBox CAM - {prof.machine} - {''.join(ch if ord(ch) < 128 and ch not in '()' else ' ' for ch in title)})")
    G(f"(Stock {J['w']:g}x{J['h']:g} mm, {len(parts)} parts; origin = lower-left corner of the stock; units mm)")
    G("G21 G90 G17 G94")

    if prof.machine == "router":
        G(f"M3 S{prof.rpm}"); G("G4 P2"); G(f"G0 Z{_fmt(prof.z_safe)}")
        z_tab = -(prof.depth_total - prof.tab_h)

        def router_line(q, depth, feed):
            nonlocal feed_time, score_len, cur
            rapid_to(*q[0][:2]); G(f"G1 Z{_fmt(-depth)} F{_fmt(prof.plunge)}"); feed_time += depth / prof.plunge
            first = True
            for pt in q[1:]:
                G(f"G1 X{_fmt(pt[0])} Y{_fmt(pt[1])}" + (f" F{_fmt(feed)}" if first else "")); first = False
                seg = float(np.hypot(pt[0] - cur[0], pt[1] - cur[1])); feed_time += seg / feed; score_len += seg; cur = np.array(pt[:2]); track(pt)
            G(f"G0 Z{_fmt(prof.z_safe)}")

        for q in _nn_order([q for _, q in score_lines], cur):
            router_line(q, prof.crease_depth, prof.feed)
        depths = []
        d = prof.pass_depth
        while d < prof.depth_total - 1e-6:
            depths.append(d); d += prof.pass_depth
        depths.append(prof.depth_total)

        def router_contour(ring, with_tabs):
            nonlocal feed_time, cut_len, cur, n_tabs, n_passes, short_tabs
            ring = _rotate_ring(ring, cur)
            seg_len = np.hypot(*np.diff(ring, axis=0).T); total = float(seg_len.sum()); cum = np.concatenate([[0], np.cumsum(seg_len)])
            spans = _tab_spans(total, prof.tab_count, prof.tab_w) if with_tabs and prof.tabs and total > prof.tab_w * 6 else []
            if with_tabs and prof.tabs and not spans:
                short_tabs += 1
            if spans:
                n_tabs += len(spans)
            rapid_to(*ring[0][:2])
            z_cur = None
            for pi, depth in enumerate(depths):
                n_passes += 1
                zt = -depth
                if z_cur is None:
                    G(f"G1 Z{_fmt(zt)} F{_fmt(prof.plunge)}"); feed_time += depth / prof.plunge
                elif abs(zt - z_cur) > 1e-6:
                    G(f"G1 Z{_fmt(zt)} F{_fmt(prof.plunge)}"); feed_time += abs(zt - z_cur) / prof.plunge
                z_cur = zt; first = True
                zz = zt
                for k in range(1, len(ring)):
                    a, b = ring[k - 1], ring[k]; s0, s1 = cum[k - 1], cum[k]
                    cuts_at = sorted({max(s0, min(s1, v)) for sp in spans for v in sp if s0 < v < s1})
                    pts_s = [s0] + cuts_at + [s1]
                    for u, v in zip(pts_s[:-1], pts_s[1:]):
                        mid = (u + v) / 2
                        in_tab = any(sp[0] <= mid <= sp[1] for sp in spans)
                        want = max(zt, z_tab) if (in_tab and zt < z_tab) else zt
                        if abs(want - zz) > 1e-6:
                            G(f"G1 Z{_fmt(want)} F{_fmt(prof.plunge)}"); feed_time += abs(want - zz) / prof.plunge; zz = want; first = True
                        f = (v - s0) / max(s1 - s0, 1e-9); pt = a + (b - a) * f
                        G(f"G1 X{_fmt(pt[0])} Y{_fmt(pt[1])}" + (f" F{_fmt(prof.feed)}" if first else "")); first = False
                        seg = float(np.hypot(pt[0] - cur[0], pt[1] - cur[1])); feed_time += seg / prof.feed; cut_len += seg; cur = pt[:2].copy(); track(pt)
                if abs(zz - zt) > 1e-6:
                    G(f"G1 Z{_fmt(zt)} F{_fmt(prof.plunge)}"); zz = zt; z_cur = zt
            G(f"G0 Z{_fmt(prof.z_safe)}")

        for _, ring, _t in _order_rings(tool_holes, cur):
            router_contour(ring, False)
        for lab, o in opens:
            router_line(o, prof.depth_total, prof.feed); cut_len += LineString(o).length
        for _, ring, _t in _order_rings(tool_outer, cur):
            router_contour(ring, True)
        G(f"G0 Z{_fmt(prof.z_safe)}"); G("M5"); G("G0 X0 Y0"); G("M30")
    else:
        smax = prof.laser_smax; sp = lambda pw: int(round(pw / 100 * smax))
        G("M4 S0")
        if prof.air:
            G("M8")

        def laser_line(q, power, speed, passes=1):
            nonlocal feed_time, cut_len, score_len, cur
            for _ in range(passes):
                rapid_to(*q[0][:2]); first = True
                for pt in q[1:]:
                    G(f"G1 X{_fmt(pt[0])} Y{_fmt(pt[1])}" + (f" F{_fmt(speed)} S{sp(power)}" if first else "")); first = False
                    seg = float(np.hypot(pt[0] - cur[0], pt[1] - cur[1])); feed_time += seg / speed
                    if power == prof.cut_power and speed == prof.cut_speed:
                        cut_len += seg
                    else:
                        score_len += seg
                    cur = np.array(pt[:2]); track(pt)
                n_passes_inc()

        def n_passes_inc():
            nonlocal n_passes
            n_passes += 1

        ordered = _nn_order([q for _, q in score_lines], cur)
        for q in ordered:
            laser_line(q, prof.score_power, prof.score_speed)
        for _, ring, _t in _order_rings(tool_holes, cur):
            laser_line(_rotate_ring(ring, cur), prof.cut_power, prof.cut_speed, prof.cut_passes)
        for lab, o in opens:
            laser_line(o, prof.cut_power, prof.cut_speed, prof.cut_passes)
        for _, ring, _t in _order_rings(tool_outer, cur):
            laser_line(_rotate_ring(ring, cur), prof.cut_power, prof.cut_speed, prof.cut_passes)
        if prof.air:
            G("M9")
        G("M5"); G("G0 X0 Y0"); G("M2")

    # ---------------- checks
    EN = prof.lang == "en"

    def L(es, en):
        return en if EN else es

    def chk(i, st, title, detail):
        checks.append({"id": i, "status": st, "title": title, "detail": detail})

    allx = xs + [0.0]; ally = ys + [0.0]
    bx0, by0, bx1, by1 = (min(allx), min(ally), max(allx), max(ally)) if xs else (0, 0, 0, 0)
    over = max(-bx0, -by0, bx1 - prof.bed_w, by1 - prof.bed_h, 0)
    chk("bed", "fail" if over > 0.01 else "ok", L("Área de trabajo", "Work area"),
        L(f"El recorrido ocupa {bx1 - bx0:.1f} × {by1 - by0:.1f} mm; la máquina admite {prof.bed_w:g} × {prof.bed_h:g} mm.", f"The toolpath spans {bx1 - bx0:.1f} × {by1 - by0:.1f} mm; the machine bed is {prof.bed_w:g} × {prof.bed_h:g} mm.")
        + ((L(f" Se sale {over:.1f} mm de la mesa.", f" It exceeds the bed by {over:.1f} mm.")) if over > 0.01 else ""))
    stock_out = max(-bx0, -by0, bx1 - J['w'], by1 - J['h'], 0)
    chk("stock", "warn" if stock_out > 0.01 else "ok", L("Recorrido dentro del material", "Toolpath inside the stock"),
        L(f"El recorrido de la herramienta sale del material por {stock_out:.1f} mm (las piezas están muy cerca del borde).", f"The tool path leaves the stock by {stock_out:.1f} mm (parts are very close to the edge).") if stock_out > 0.01 else L("Todo el recorrido queda dentro del material.", "The whole toolpath stays inside the stock."))
    T_GAP = L("Separación entre piezas", "Spacing between parts")
    if prof.machine == "router":
        worst = 1e9; wp = None
        for a in range(len(outer_polys)):
            for b in range(a + 1, len(outer_polys)):
                d = outer_polys[a][1].distance(outer_polys[b][1])
                if d < worst:
                    worst, wp = d, (outer_polys[a][0], outer_polys[b][0])
        if wp is None:
            chk("gap", "ok", T_GAP, L("Una sola pieza.", "A single part."))
        elif worst < prof.tool_dia - 1e-6:
            chk("gap", "fail", T_GAP, L(f"{wp[0]} y {wp[1]} están a {worst:.2f} mm; la fresa de Ø{prof.tool_dia:g} mm necesita al menos esa distancia entre piezas o cortará la vecina.", f"{wp[0]} and {wp[1]} are {worst:.2f} mm apart; a Ø{prof.tool_dia:g} mm bit needs at least that between parts or it will cut the neighbour."))
        else:
            chk("gap", "ok", T_GAP, L(f"La menor separación es {worst:.2f} mm (fresa Ø{prof.tool_dia:g} mm).", f"Smallest spacing is {worst:.2f} mm (Ø{prof.tool_dia:g} mm bit)."))
        chk("holes", "fail" if bad_holes else "ok", L("Huecos que la fresa puede cortar", "Holes the bit can cut"),
            (L("; ".join(f"{a}: hueco ≈ Ø{d} mm" for a, d in bad_holes[:5]) + f" no cabe la fresa Ø{prof.tool_dia:g} mm.", "; ".join(f"{a}: hole ≈ Ø{d} mm" for a, d in bad_holes[:5]) + f" is too small for the Ø{prof.tool_dia:g} mm bit.")) if bad_holes else L("Todos los huecos admiten la fresa.", "All holes admit the bit."))
        chk("corners", "warn" if corner_loss > 0.5 else "ok", L("Esquinas interiores", "Inside corners"),
            L(f"Las esquinas interiores quedarán redondeadas (radio {r:g} mm); se pierden ≈{corner_loss:.1f} mm² en los huecos.", f"Inside corners will be rounded (radius {r:g} mm); ≈{corner_loss:.1f} mm² is lost in the holes.") if corner_loss > 0.5 else L("Sin pérdida apreciable en esquinas interiores.", "No appreciable loss in inside corners."))
        if prof.tabs and not short_tabs:
            td = L(f"{n_tabs} puentes de {prof.tab_w:g} × {prof.tab_h:g} mm.", f"{n_tabs} tabs of {prof.tab_w:g} × {prof.tab_h:g} mm.")
        elif prof.tabs:
            td = L("Contornos muy cortos para llevar puentes; la pieza puede moverse al terminar el corte.", "Contours too short to carry tabs; the part may shift when the cut finishes.")
        else:
            td = L("Sin puentes: la pieza queda suelta al terminar; sujétala con cinta/vacío o actívalos.", "No tabs: the part comes loose at the end; hold it with tape/vacuum or enable them.")
        chk("tabs", "warn" if short_tabs else ("ok" if prof.tabs else "warn"), L("Puentes de sujeción", "Holding tabs"), td)
        chk("passes", "warn" if prof.pass_depth > prof.tool_dia else "ok", L("Profundidad por pasada", "Depth per pass"),
            L(f"{prof.pass_depth:g} mm por pasada ({len(depths)} pasadas hasta {prof.depth_total:g} mm).", f"{prof.pass_depth:g} mm per pass ({len(depths)} passes down to {prof.depth_total:g} mm).")
            + (L(" Es mayor que el diámetro de la fresa: exigente; baja la pasada o el avance.", " It is larger than the bit diameter: demanding; lower the pass depth or the feed.") if prof.pass_depth > prof.tool_dia else ""))
    else:
        worst = 1e9
        for a in range(len(outer_polys)):
            for b in range(a + 1, len(outer_polys)):
                worst = min(worst, outer_polys[a][1].distance(outer_polys[b][1]))
        tight = worst < max(2 * prof.kerf, 0.5)
        chk("gap", "warn" if tight else "ok", T_GAP,
            L(f"La separación mínima es de {worst:.2f} mm; con el ancho de corte del láser puede quemar la pieza vecina.", f"Minimum spacing is {worst:.2f} mm; with the laser kerf it may burn the neighbouring part.") if tight else (L("Separación suficiente.", "Enough spacing.") if worst < 1e8 else L("Una sola pieza.", "A single part.")))
        chk("laser", "ok", L("Parámetros del láser", "Laser settings"),
            L(f"Corte {prof.cut_power:g} % a {prof.cut_speed:g} mm/min × {prof.cut_passes} pasada(s); marcado {prof.score_power:g} % a {prof.score_speed:g} mm/min. Haz una prueba de potencia/velocidad en material de desecho.",
              f"Cut {prof.cut_power:g} % at {prof.cut_speed:g} mm/min × {prof.cut_passes} pass(es); score {prof.score_power:g} % at {prof.score_speed:g} mm/min. Run a power/speed test on scrap material."))
    chk("open", "warn" if opens else "ok", L("Contornos de corte cerrados", "Closed cutting contours"),
        L(f"{len(opens)} línea(s) de corte abiertas: se cortan sin compensar la herramienta.", f"{len(opens)} open cut line(s): they are cut without tool compensation.") if opens else L("Todos los contornos de corte están cerrados.", "All cutting contours are closed."))
    chk("empty", "fail" if not out_has_motion(out) else "ok", L("Hay recorrido", "Toolpath present"),
        L("No se generó ningún recorrido: revisa que el diseño tenga líneas de corte.", "No toolpath was generated: check that the design has cut lines.") if not out_has_motion(out) else L(f"{len(out)} líneas de G-code.", f"{len(out)} G-code lines."))

    feeds_time = feed_time + rap_len / prof.rapid
    stats = {"minutes": round(feeds_time * 1.1, 1), "cut_mm": round(cut_len, 1), "score_mm": round(score_len, 1), "rapid_mm": round(rap_len, 1), "parts": len(parts),
             "tabs": n_tabs, "passes": n_passes, "lines": len(out), "bbox": [round(bx0, 2), round(by0, 2), round(bx1, 2), round(by1, 2)]}
    worst_status = "fail" if any(c["status"] == "fail" for c in checks) else ("warn" if any(c["status"] == "warn" for c in checks) else "ok")
    return {"gcode": "\n".join(out) + "\n", "stats": stats, "checks": checks, "status": worst_status, "machine": prof.machine}


def out_has_motion(lines):
    return any(l.startswith("G1") for l in lines)


def _order_rings(rings, cur):
    """Order closed tool-path rings by nearest start vertex (greedy)."""
    left, out, c = list(rings), [], np.array(cur, float)
    while left:
        k = min(range(len(left)), key=lambda i: float(np.min(np.hypot(left[i][1][:, 0] - c[0], left[i][1][:, 1] - c[1]))))
        item = left.pop(k); out.append(item)
        c = item[1][int(np.argmin(np.hypot(item[1][:, 0] - c[0], item[1][:, 1] - c[1])))]
    return out
