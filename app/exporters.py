"""Layout statistics and exporters (PDF proof, DXF for the die maker, SVG, CSV/JSON report)."""
from __future__ import annotations

import csv
import io
import math
from dataclasses import dataclass, field

import numpy as np

from .nesting import allowed_angles, NestOptions, Placement, SheetSpec, rot_pts

COLORS = {"cut": "#e60000", "crease": "#0050ff", "perf": "#00a040", "bleed": "#2f9e44", "groove": "#c026d3"}
ROLE_LAYER = {"cut": "CUT", "crease": "CREASE", "perf": "PERF", "bleed": "BLEED", "groove": "GLUE_GROOVE"}
LETTERS = "ABCDEFGHIJKL"


@dataclass
class LayoutDesign:
    name: str
    sil: object                # outline used for packing (cut outline or bleed envelope)
    cut_sil: object            # net carton outline (cut)
    paths: list                # [(pts_mm, closed, role)]  roles: cut|crease|perf|bleed|groove
    carton_grain: str = "any"
    quantity: int = 0
    max_up: int = 0
    rot_mode: str = "grain"

    @property
    def letter(self):
        return ""


@dataclass
class Layout:
    id: str
    spec: SheetSpec
    opts: NestOptions
    placements: list
    designs: list
    method: str
    seconds: float
    notes: list = field(default_factory=list)
    stats: dict = field(default_factory=dict)
    min_gap: float | None = None
    price_per_m2: float = 0.0
    blocked: list = field(default_factory=list)   # polygons (sheet mm): knots / defects / damaged zones
    profile: str = "press"                        # press | material
    sheet_label: str = ""
    letters: list = field(default_factory=list)    # letter of each local design (when a sheet holds only some of the designs)

    @property
    def name(self):
        return " + ".join(d.name for d in self.designs)

    def letter_of(self, d):
        return self.letters[d] if self.letters else LETTERS[d]

    def label(self, i, number):
        """Carton label: 'A3' for several designs, '3' for one."""
        return f"{self.letter_of(self.placements[i].design)}{number}" if (len(self.designs) > 1 or self.letters) else str(number)


def transform(pts, pl: Placement):
    return rot_pts(pts, pl.rot) + np.array([pl.tx, pl.ty])


def compute_stats(L: Layout) -> dict:
    from shapely import affinity
    from .nesting import rot_geom

    s, n = L.spec, len(L.placements)
    ux0, uy0, ux1, uy1 = s.usable()
    sheet_area = s.width * s.height
    usable_area = max(0.0, (ux1 - ux0) * (uy1 - uy0))
    counts = [0] * len(L.designs)
    rots = {}
    for p in L.placements:
        counts[p.design] += 1
        k = round(p.rot % 360, 1)
        rots[k] = rots.get(k, 0) + 1
    used = sum(c * d.cut_sil.area for c, d in zip(counts, L.designs))
    ext = None
    if n:
        bs = [affinity.translate(rot_geom(L.designs[p.design].sil, p.rot), p.tx, p.ty).bounds for p in L.placements]
        ext = [min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)]
    sheet_cost = L.price_per_m2 * sheet_area / 1e6 if L.price_per_m2 else 0.0
    per = []
    for i, (d, c) in enumerate(zip(L.designs, counts)):
        b = d.cut_sil.bounds
        row = {"index": i, "name": d.name, "letter": L.letter_of(i), "count": c, "net_area_mm2": round(d.cut_sil.area, 1),
               "bbox_mm": [round(b[2] - b[0], 2), round(b[3] - b[1], 2)], "quantity": d.quantity,
               "grain": d.carton_grain, "rot_mode": d.rot_mode,
               "allowed_rotations": allowed_angles(L.opts.sheet_grain, d.carton_grain, L.opts.rot_step, d.rot_mode)}
        if sheet_cost and used > 0 and c:
            row["board_cost_per_1000"] = round(sheet_cost * d.cut_sil.area / used * 1000, 2)
        if d.quantity and c:
            row["sheets_for_quantity"] = math.ceil(d.quantity / c)
            row["overproduction"] = row["sheets_for_quantity"] * 0 + 0  # filled below
        per.append(row)
    sheets_needed = None
    if all(r["quantity"] > 0 for r in per) and all(r["count"] > 0 for r in per):
        sheets_needed = max(math.ceil(r["quantity"] / r["count"]) for r in per)
        for r in per:
            r["overproduction"] = sheets_needed * r["count"] - r["quantity"]
    st = {
        "cartons_per_sheet": n,
        "method": L.method,
        "sheet_mm": [s.width, s.height],
        "usable_mm": [round(ux1 - ux0, 2), round(uy1 - uy0, 2)],
        "designs": per,
        "sheet_utilisation_pct": round(100 * used / sheet_area, 2) if sheet_area else 0,
        "usable_utilisation_pct": round(100 * used / usable_area, 2) if usable_area else 0,
        "waste_pct": round(100 * (1 - used / sheet_area), 2) if sheet_area else 0,
        "rotations": {str(k): v for k, v in sorted(rots.items())},
        "layout_extent_mm": [round(v, 2) for v in ext] if ext else None,
        "min_spacing_mm": round(L.min_gap, 2) if L.min_gap is not None else None,
        "gap_mm": L.opts.gap,
        "sheets_needed": sheets_needed,
        "seconds": round(L.seconds, 1),
    }
    if len(L.designs) == 1:
        st["carton_bbox_mm"] = per[0]["bbox_mm"]
        st["carton_area_mm2"] = per[0]["net_area_mm2"]
        st["sheets_per_1000"] = math.ceil(1000 / n) if n else None
    if sheet_cost and n:
        st["sheet_cost"] = round(sheet_cost, 4)
        if len(L.designs) == 1:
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
    if L.blocked:
        bd = " ".join("M" + " L".join(f"{_fmt(x)},{_fmt(y)}" for x, y in list(b.exterior.coords)) + " Z" for b in L.blocked)
        out.append(f'<g id="BLOCKED"><path d="{bd}" fill="#c92a2a" fill-opacity="0.25" stroke="#c92a2a" stroke-width="0.3"/></g>')
    groups = {"cut": [], "crease": [], "perf": [], "bleed": [], "groove": []}
    for pl in L.placements:
        for pts, closed, role in L.designs[pl.design].paths:
            if role not in groups:
                continue
            q = transform(pts, pl)
            d = "M" + " L".join(f"{_fmt(x)},{_fmt(y)}" for x, y in q) + (" Z" if closed else "")
            groups[role].append(d)
    dash = {"cut": "", "crease": ' stroke-dasharray="2,1"', "perf": ' stroke-dasharray="1,1"', "bleed": "", "groove": ""}
    for role in ("bleed", "groove", "perf", "crease", "cut"):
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
    doc.layers.add("BLEED", color=3)
    doc.layers.add("GLUE_GROOVE", color=6)
    doc.layers.add("BLOCKED", color=1, linetype="DASHED")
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
    for b in L.blocked:
        msp.add_lwpolyline([tuple(map(float, p)) for p in list(b.exterior.coords)[:-1]], close=True, dxfattribs={"layer": "BLOCKED"})
    layer = ROLE_LAYER
    for pl in L.placements:
        for pts, closed, role in L.designs[pl.design].paths:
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
                 ("gap_mm", L.opts.gap), ("sheet_grain", L.opts.sheet_grain), ("rotation_step_deg", L.opts.rot_step)):
        w.writerow([k, v])
    for k, v in L.stats.items():
        if k != "designs":
            w.writerow([k, v])
    w.writerow([])
    w.writerow(["design", "name", "cartons_per_sheet", "net_area_mm2", "bbox_w_mm", "bbox_h_mm", "quantity", "overproduction", "grain_on_drawing", "rotation_policy", "allowed_rotations_deg"])
    for r in L.stats["designs"]:
        w.writerow([r["letter"], r["name"], r["count"], r["net_area_mm2"], r["bbox_mm"][0], r["bbox_mm"][1], r["quantity"], r.get("overproduction", ""),
                    {"x": "horizontal", "y": "vertical", "any": "not set"}.get(r.get("grain"), r.get("grain")), r.get("rot_mode", ""), "/".join(str(a) for a in r.get("allowed_rotations", []))])
    w.writerow([])
    w.writerow(["carton", "design", "rotation_deg", "tx_mm", "ty_mm"])
    for i, p in enumerate(L.placements, 1):
        w.writerow([i, L.letter_of(p.design), round(p.rot, 2), round(p.tx, 3), round(p.ty, 3)])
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
    top_h, bot_h = 16, 54 + 5.5 * len(L.designs)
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
    if L.blocked:
        c.saveState()
        c.setFillColorRGB(0.79, 0.16, 0.16, alpha=0.25)
        c.setStrokeColorRGB(0.79, 0.16, 0.16)
        c.setLineWidth(0.4)
        for b in L.blocked:
            p = c.beginPath()
            cs_ = list(b.exterior.coords)
            p.moveTo(*P(*cs_[0]))
            for x, y in cs_[1:]:
                p.lineTo(*P(x, y))
            p.close()
            c.drawPath(p, stroke=1, fill=1)
        c.restoreState()
    # gripper label
    c.setFillColorRGB(0.3, 0.3, 0.3)
    c.setFont("Helvetica-Bold", 7)
    c.drawCentredString(P(W / 2, 0)[0], (oy - 4) * mm, ("GRIPPER EDGE  (feed direction  ^)" if L.profile == "press" else "BOTTOM EDGE (y = 0)") + (f"   |   {L.sheet_label}" if L.sheet_label else ""))
    c.setFont("Helvetica", 7)
    c.drawCentredString(P(W / 2, 0)[0], (oy + H * sc + 2) * mm, f"{W:g} mm")
    c.saveState()
    c.translate((ox - 3) * mm, P(0, H / 2)[1])
    c.rotate(90)
    c.drawCentredString(0, 0, f"{H:g} mm")
    c.restoreState()

    dash = {"cut": None, "crease": (3, 1.5), "perf": (1, 1), "bleed": None, "groove": None}
    for role in ("bleed", "groove", "perf", "crease", "cut"):
        c.setStrokeColorRGB(*_rgb(COLORS[role]))
        c.setLineWidth(0.45 if role == "cut" else 0.25)
        c.setDash(*dash[role]) if dash[role] else c.setDash()
        for pl in L.placements:
            for pts, closed, r in L.designs[pl.design].paths:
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
        cen = affinity.translate(rot_geom(L.designs[pl.design].cut_sil, pl.rot), pl.tx, pl.ty).representative_point()
        c.drawCentredString(P(cen.x, cen.y)[0], P(cen.x, cen.y)[1] - 2, L.label(i - 1, sum(1 for q in L.placements[:i] if q.design == pl.design)))

    # margin labels inside the border zones
    c.setFillColorRGB(0.45, 0.45, 0.45)
    c.setFont("Helvetica", 6)
    zones = [("Gripper", s.gripper, W / 2, s.gripper / 2, 0), ("Tail", s.tail, W / 2, H - s.tail / 2, 0)]
    for nm, v, zx, zy, _ in zones:
        if v * sc >= 2.6:
            c.drawCentredString(P(zx, zy)[0], P(zx, zy)[1] - 2, f"{nm} {v:g}")
    # summary block
    st = L.stats
    y = (bot_h - 6) * mm
    c.setFillColorRGB(0, 0, 0)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(M * mm, y, "Summary")
    c.setFont("Helvetica", 9)
    rows = [
        ("Cartons per sheet", f"{st['cartons_per_sheet']}   ({L.method})"),
        ("Sheet utilisation", f"{st['sheet_utilisation_pct']}%  (waste {st['waste_pct']}%)"),
        ("Usable area", f"{st['usable_mm'][0]:g} x {st['usable_mm'][1]:g} mm"),
        ("Rotations", "  ".join(f"{k:g} deg x{v}" for k, v in ((float(a), b) for a, b in st["rotations"].items()))),
    ]
    rows2 = [
        ("Margins G/T/L/R", f"{s.gripper:g} / {s.tail:g} / {s.left:g} / {s.right:g} mm"),
        ("Colour bar", f"{s.bar:g} mm at {s.bar_edge}" if s.bar else "none"),
        ("Spacing between cartons", f"{L.opts.gap:g} mm  (min measured {st['min_spacing_mm'] if st['min_spacing_mm'] is not None else '-'} mm)"),
        ("Sheet grain", {"any": "any", "w": "along width (X)", "h": "along height (Y)"}.get(L.opts.sheet_grain, L.opts.sheet_grain)),
    ]
    for i, (k, v) in enumerate(rows):
        c.drawString(M * mm, (bot_h - 13 - i * 5.5) * mm, f"{k}:")
        c.drawString((M + 42) * mm, (bot_h - 13 - i * 5.5) * mm, v)
    x2 = Pw / 2
    for i, (k, v) in enumerate(rows2):
        c.drawString(x2 * mm, (bot_h - 13 - i * 5.5) * mm, f"{k}:")
        c.drawString((x2 + 42) * mm, (bot_h - 13 - i * 5.5) * mm, v)
    yy = bot_h - 13 - 4 * 5.5 - 2
    c.setFont("Helvetica-Bold", 9)
    c.drawString(M * mm, yy * mm, "Design")
    c.drawString((M + 62) * mm, yy * mm, "Up")
    c.drawString((M + 76) * mm, yy * mm, "Carton size (mm)")
    c.drawString((M + 120) * mm, yy * mm, "Requested / over-run")
    c.setFont("Helvetica", 9)
    for i, r in enumerate(st["designs"]):
        yy -= 5
        c.drawString(M * mm, yy * mm, f"{r['letter'] if len(st['designs']) > 1 else ''} {r['name']}"[:34])
        c.drawString((M + 62) * mm, yy * mm, str(r["count"]))
        c.drawString((M + 76) * mm, yy * mm, f"{r['bbox_mm'][0]:g} x {r['bbox_mm'][1]:g}")
        c.drawString((M + 120) * mm, yy * mm, f"{r['quantity']} / {r.get('overproduction', '-')}" if r["quantity"] else "-")
    c.setFont("Helvetica", 7.5)
    _pol = {"grain": "obey grain", "flip": "0/180 only", "fixed": "as drawn", "free": "free rotation"}
    for r in st["designs"]:
        yy -= 3.8
        c.drawString(M * mm, yy * mm, f"{r['letter'] if len(st['designs']) > 1 else ''} grain on drawing: {({'x': 'horizontal', 'y': 'vertical', 'any': 'not set'}).get(r.get('grain'), '-')}  |  rotation: {_pol.get(r.get('rot_mode'), '-')} ({'/'.join(str(a) for a in r.get('allowed_rotations', []))} deg)")
    c.setFont("Helvetica", 9)
    yy -= 7
    if st.get("sheets_needed"):
        c.drawString(M * mm, yy * mm, f"Sheets needed for the requested quantities: {st['sheets_needed']}")
        yy -= 5
    if "board_cost_per_1000" in st:
        c.drawString(M * mm, yy * mm, f"Board cost per 1000 cartons: {st['board_cost_per_1000']}")
    c.showPage()
    c.save()
    return buf.getvalue()
