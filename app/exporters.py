"""Layout statistics and exporters (PDF proof, DXF for the die maker, SVG, CSV/JSON report)."""
from __future__ import annotations

import csv
import io
import math
from dataclasses import dataclass, field

import numpy as np

from .nesting import NestOptions, Placement, SheetSpec, rot_pts

COLORS = {"cut": "#e60000", "crease": "#0050ff", "perf": "#00a040"}


@dataclass
class Layout:
    id: str
    name: str                  # dieline name
    spec: SheetSpec
    opts: NestOptions
    placements: list
    sil: object                # shapely silhouette (mm)
    paths: list                # [(pts_mm, closed, role)]  roles: cut|crease|perf
    method: str
    seconds: float
    notes: list = field(default_factory=list)
    stats: dict = field(default_factory=dict)
    min_gap: float | None = None
    price_per_m2: float = 0.0


def transform(pts, pl: Placement):
    return rot_pts(pts, pl.rot) + np.array([pl.tx, pl.ty])


def compute_stats(L: Layout) -> dict:
    s, sil, n = L.spec, L.sil, len(L.placements)
    ux0, uy0, ux1, uy1 = s.usable()
    sheet_area = s.width * s.height
    usable_area = max(0.0, (ux1 - ux0) * (uy1 - uy0))
    used = n * sil.area
    minx, miny, maxx, maxy = sil.bounds
    rots = {}
    for p in L.placements:
        rots[p.rot] = rots.get(p.rot, 0) + 1
    ext = None
    if n:
        from shapely import affinity
        from .nesting import rot_geom
        xs0, ys0, xs1, ys1 = [], [], [], []
        for p in L.placements:
            b = affinity.translate(rot_geom(sil, p.rot), p.tx, p.ty).bounds
            xs0.append(b[0]); ys0.append(b[1]); xs1.append(b[2]); ys1.append(b[3])
        ext = [min(xs0), min(ys0), max(xs1), max(ys1)]
    st = {
        "cartons_per_sheet": n,
        "method": L.method,
        "sheet_mm": [s.width, s.height],
        "usable_mm": [round(ux1 - ux0, 2), round(uy1 - uy0, 2)],
        "carton_bbox_mm": [round(maxx - minx, 2), round(maxy - miny, 2)],
        "carton_area_mm2": round(sil.area, 1),
        "sheet_utilisation_pct": round(100 * used / sheet_area, 2) if sheet_area else 0,
        "usable_utilisation_pct": round(100 * used / usable_area, 2) if usable_area else 0,
        "waste_pct": round(100 * (1 - used / sheet_area), 2) if sheet_area else 0,
        "rotations": {str(k): v for k, v in sorted(rots.items())},
        "layout_extent_mm": [round(v, 2) for v in ext] if ext else None,
        "min_spacing_mm": round(L.min_gap, 2) if L.min_gap is not None else None,
        "gap_mm": L.opts.gap,
        "sheets_per_1000": math.ceil(1000 / n) if n else None,
        "seconds": round(L.seconds, 1),
    }
    if L.price_per_m2 and n:
        sheet_cost = L.price_per_m2 * sheet_area / 1e6
        st["sheet_cost"] = round(sheet_cost, 4)
        st["board_cost_per_carton"] = round(sheet_cost / n, 5)
        st["board_cost_per_1000"] = round(sheet_cost / n * 1000, 2)
    return st


def _fmt(v):
    return f"{v:.3f}".rstrip("0").rstrip(".")


# --------------------------------------------------------------------------- SVG
def export_svg(L: Layout) -> bytes:
    s = L.spec
    W, H = s.width, s.height
    ux0, uy0, ux1, uy1 = s.usable()
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{_fmt(W)}mm" height="{_fmt(H)}mm" viewBox="0 0 {_fmt(W)} {_fmt(H)}">']
    out.append(f'<g transform="translate(0,{_fmt(H)}) scale(1,-1)" fill="none" stroke-linejoin="round">')
    out.append(f'<g id="SHEET"><rect x="0" y="0" width="{_fmt(W)}" height="{_fmt(H)}" stroke="#888" stroke-width="0.3"/>'
               f'<rect x="{_fmt(ux0)}" y="{_fmt(uy0)}" width="{_fmt(ux1-ux0)}" height="{_fmt(uy1-uy0)}" stroke="#888" stroke-width="0.2" stroke-dasharray="3,2"/></g>')
    if s.bar > 0 and s.bar_edge in ("gripper", "tail"):
        by0 = s.gripper if s.bar_edge == "gripper" else H - s.tail - s.bar
        out.append(f'<g id="COLORBAR"><rect x="{_fmt(s.left)}" y="{_fmt(by0)}" width="{_fmt(W-s.left-s.right)}" height="{_fmt(s.bar)}" fill="#fff3c4" stroke="#c9a400" stroke-width="0.2"/></g>')
    groups = {"cut": [], "crease": [], "perf": []}
    for pl in L.placements:
        for pts, closed, role in L.paths:
            if role not in groups:
                continue
            q = transform(pts, pl)
            d = "M" + " L".join(f"{_fmt(x)},{_fmt(y)}" for x, y in q) + (" Z" if closed else "")
            groups[role].append(d)
    dash = {"cut": "", "crease": ' stroke-dasharray="2,1"', "perf": ' stroke-dasharray="1,1"'}
    for role in ("perf", "crease", "cut"):
        if groups[role]:
            out.append(f'<g id="{role.upper()}" stroke="{COLORS[role]}" stroke-width="0.25"{dash[role]}><path d="{" ".join(groups[role])}"/></g>')
    out.append("</g></svg>")
    return "\n".join(out).encode("utf-8")


# --------------------------------------------------------------------------- DXF
def export_dxf(L: Layout) -> bytes:
    import ezdxf

    doc = ezdxf.new("R2010", setup=True)
    doc.units = 4  # mm
    doc.layers.add("SHEET", color=8)
    doc.layers.add("PRESS_AREA", color=8, linetype="DASHED")
    doc.layers.add("COLORBAR", color=2)
    doc.layers.add("CUT", color=1)
    doc.layers.add("CREASE", color=5, linetype="DASHED")
    doc.layers.add("PERF", color=3, linetype="DASHED")
    doc.layers.add("INFO", color=7)
    msp = doc.modelspace()
    s = L.spec
    ux0, uy0, ux1, uy1 = s.usable()

    def rect(x0, y0, x1, y1, layer):
        msp.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True, dxfattribs={"layer": layer})

    rect(0, 0, s.width, s.height, "SHEET")
    rect(ux0, uy0, ux1, uy1, "PRESS_AREA")
    if s.bar > 0 and s.bar_edge in ("gripper", "tail"):
        by0 = s.gripper if s.bar_edge == "gripper" else s.height - s.tail - s.bar
        rect(s.left, by0, s.width - s.right, by0 + s.bar, "COLORBAR")
    layer = {"cut": "CUT", "crease": "CREASE", "perf": "PERF"}
    for pl in L.placements:
        for pts, closed, role in L.paths:
            if role not in layer:
                continue
            q = transform(pts, pl)
            if closed and np.allclose(q[0], q[-1]):
                q = q[:-1]
            if len(q) < 2:
                continue
            if len(q) == 2 and not closed:
                msp.add_line(tuple(q[0]), tuple(q[1]), dxfattribs={"layer": layer[role]})
            else:
                msp.add_lwpolyline([tuple(map(float, p)) for p in q], close=bool(closed), dxfattribs={"layer": layer[role]})
    t = msp.add_text(f"{L.name} | {s.width:g}x{s.height:g} mm | {len(L.placements)} up | gap {L.opts.gap:g} mm",
                     dxfattribs={"layer": "INFO", "height": 5})
    t.dxf.insert = (0, -12)
    buf = io.StringIO()
    doc.write(buf)
    return buf.getvalue().encode("utf-8")


# --------------------------------------------------------------------------- CSV / JSON
def export_csv(L: Layout) -> bytes:
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["parameter", "value"])
    w.writerow(["dieline", L.name])
    s = L.spec
    for k, v in (("sheet_width_mm", s.width), ("sheet_height_mm", s.height), ("gripper_mm", s.gripper), ("tail_mm", s.tail),
                 ("left_mm", s.left), ("right_mm", s.right), ("color_bar_mm", s.bar), ("color_bar_edge", s.bar_edge),
                 ("gap_mm", L.opts.gap), ("sheet_grain", L.opts.sheet_grain), ("carton_grain", L.opts.carton_grain)):
        w.writerow([k, v])
    for k, v in L.stats.items():
        w.writerow([k, v])
    w.writerow([])
    w.writerow(["carton", "rotation_deg", "tx_mm", "ty_mm"])
    for i, p in enumerate(L.placements, 1):
        w.writerow([i, p.rot, round(p.tx, 3), round(p.ty, 3)])
    return buf.getvalue().encode("utf-8-sig")


# --------------------------------------------------------------------------- PDF
def _rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def export_pdf(L: Layout) -> bytes:
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    s = L.spec
    W, H = s.width, s.height
    landscape = W > H
    Pw, Ph = (420, 297) if landscape else (297, 420)  # A3 in mm
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(Pw * mm, Ph * mm))
    c.setTitle(f"Nesting - {L.name}")
    M = 12
    top_h, bot_h = 16, 44
    aw, ah = Pw - 2 * M, Ph - top_h - bot_h - M
    sc = min(aw / W, ah / H)
    ox = M + (aw - W * sc) / 2
    oy = bot_h + (ah - H * sc) / 2

    def P(x, y):
        return ((ox + x * sc) * mm, (oy + y * sc) * mm)

    c.setFont("Helvetica-Bold", 14)
    c.drawString(M * mm, (Ph - 11) * mm, f"Nesting layout  -  {L.name}")
    c.setFont("Helvetica", 9)
    c.drawRightString((Pw - M) * mm, (Ph - 11) * mm, f"{len(L.placements)} up   |   sheet {W:g} x {H:g} mm   |   scale 1:{1/sc:.2f}")

    ux0, uy0, ux1, uy1 = s.usable()
    # non-usable border (light)
    c.setFillColorRGB(0.95, 0.95, 0.95)
    c.rect(*P(0, 0), W * sc * mm, H * sc * mm, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1)
    c.rect(*P(ux0, uy0), (ux1 - ux0) * sc * mm, (uy1 - uy0) * sc * mm, stroke=0, fill=1)
    if s.bar > 0 and s.bar_edge in ("gripper", "tail"):
        by0 = s.gripper if s.bar_edge == "gripper" else H - s.tail - s.bar
        c.setFillColorRGB(1, 0.95, 0.77)
        c.rect(*P(s.left, by0), (W - s.left - s.right) * sc * mm, s.bar * sc * mm, stroke=0, fill=1)
        c.setFillColorRGB(0.6, 0.5, 0)
        c.setFont("Helvetica", 6)
        c.drawString(P(s.left + 2, by0 + s.bar / 2 - 1)[0], P(0, by0 + s.bar / 2 - 1)[1], "COLOR BAR / MARKS")
    c.setStrokeColorRGB(0.5, 0.5, 0.5)
    c.setLineWidth(0.6)
    c.rect(*P(0, 0), W * sc * mm, H * sc * mm, stroke=1, fill=0)
    c.setDash(2, 2)
    c.setLineWidth(0.3)
    c.rect(*P(ux0, uy0), (ux1 - ux0) * sc * mm, (uy1 - uy0) * sc * mm, stroke=1, fill=0)
    c.setDash()
    # gripper label
    c.setFillColorRGB(0.3, 0.3, 0.3)
    c.setFont("Helvetica-Bold", 7)
    c.drawCentredString(P(W / 2, 0)[0], (oy - 4) * mm, "GRIPPER EDGE  (feed direction  ^)")
    c.setFont("Helvetica", 7)
    c.drawCentredString(P(W / 2, 0)[0], (oy + H * sc + 2) * mm, f"{W:g} mm")
    c.saveState()
    c.translate((ox - 3) * mm, P(0, H / 2)[1])
    c.rotate(90)
    c.drawCentredString(0, 0, f"{H:g} mm")
    c.restoreState()

    dash = {"cut": None, "crease": (3, 1.5), "perf": (1, 1)}
    for role in ("perf", "crease", "cut"):
        c.setStrokeColorRGB(*_rgb(COLORS[role]))
        c.setLineWidth(0.45 if role == "cut" else 0.3)
        c.setDash(*dash[role]) if dash[role] else c.setDash()
        for pl in L.placements:
            for pts, closed, r in L.paths:
                if r != role:
                    continue
                q = transform(pts, pl)
                p = c.beginPath()
                p.moveTo(*P(*q[0]))
                for x, y in q[1:]:
                    p.lineTo(*P(x, y))
                if closed:
                    p.close()
                c.drawPath(p, stroke=1, fill=0)
    c.setDash()
    # numbers
    from shapely import affinity
    from .nesting import rot_geom
    c.setFillColorRGB(0.55, 0.55, 0.55)
    c.setFont("Helvetica", max(5, min(10, 12 * sc)))
    for i, pl in enumerate(L.placements, 1):
        cen = affinity.translate(rot_geom(L.sil, pl.rot), pl.tx, pl.ty).representative_point()
        c.drawCentredString(P(cen.x, cen.y)[0], P(cen.x, cen.y)[1] - 2, str(i))

    # summary block
    st = L.stats
    y = (bot_h - 6) * mm
    c.setFillColorRGB(0, 0, 0)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(M * mm, y, "Summary")
    c.setFont("Helvetica", 9)
    rows = [
        ("Cartons per sheet", f"{st['cartons_per_sheet']}   ({L.method})"),
        ("Carton bounding box", f"{st['carton_bbox_mm'][0]:g} x {st['carton_bbox_mm'][1]:g} mm"),
        ("Sheet utilisation", f"{st['sheet_utilisation_pct']}%  (waste {st['waste_pct']}%)"),
        ("Usable area", f"{st['usable_mm'][0]:g} x {st['usable_mm'][1]:g} mm"),
    ]
    rows2 = [
        ("Margins G/T/L/R", f"{s.gripper:g} / {s.tail:g} / {s.left:g} / {s.right:g} mm"),
        ("Colour bar", f"{s.bar:g} mm at {s.bar_edge}" if s.bar else "none"),
        ("Spacing between cartons", f"{L.opts.gap:g} mm  (min measured {st['min_spacing_mm'] if st['min_spacing_mm'] is not None else '-'} mm)"),
        ("Grain (sheet / carton)", f"{L.opts.sheet_grain} / {L.opts.carton_grain}"),
    ]
    for i, (k, v) in enumerate(rows):
        c.drawString(M * mm, (bot_h - 13 - i * 5.5) * mm, f"{k}:")
        c.drawString((M + 42) * mm, (bot_h - 13 - i * 5.5) * mm, v)
    x2 = Pw / 2
    for i, (k, v) in enumerate(rows2):
        c.drawString(x2 * mm, (bot_h - 13 - i * 5.5) * mm, f"{k}:")
        c.drawString((x2 + 42) * mm, (bot_h - 13 - i * 5.5) * mm, v)
    if "board_cost_per_1000" in st:
        c.drawString(M * mm, (bot_h - 13 - 4 * 5.5) * mm, f"Board cost per 1000 cartons: {st['board_cost_per_1000']}")
    c.showPage()
    c.save()
    return buf.getvalue()
