"""Die-maker drawing ("plano de suaje"): sheet layout + positions table + one detail page per carton with true dimensions,
all with a formal title block filled from the customer / job data."""
from __future__ import annotations

import datetime
import io
import math

import numpy as np

from .exporters import COLORS, _rgb, grain_marks, transform

STD_SCALES = [1, 1 / 1.5, 0.5, 1 / 2.5, 1 / 3, 0.25, 0.2, 1 / 6, 0.125, 0.1]

TXT = {
    "es": {
        "client": "CLIENTE", "product": "PRODUCTO", "job": "ORDEN / OT", "die": "No. DE SUAJE", "material": "MATERIAL", "maker": "FABRICANTE DE SUAJES",
        "scale": "ESCALA", "units": "UNIDADES", "date": "FECHA", "rev": "REV.", "drawn": "DIBUJÓ", "checked": "REVISÓ", "approved": "APROBÓ", "sheet": "HOJA",
        "title1": "PLANO DE SUAJE — DISPOSICIÓN EN PLIEGO", "title2": "PLANO DE SUAJE — TABLA DE POSICIONES", "title3": "PLANO DE SUAJE — DETALLE DE CAJA",
        "tol": "TOLERANCIA GENERAL", "size": "TAMAÑO PLIEGO", "up": "CAJAS POR PLIEGO", "grain_sheet": "FIBRA DEL PLIEGO", "grain_box": "FIBRA DE LA CAJA",
        "cut": "Corte", "crease": "Hendido", "perf": "Perforado", "bleed": "Sangrado", "groove": "Zurco",
        "legend": "SIMBOLOGÍA", "notes": "NOTAS", "gripper": "Pinza", "tail": "Cola", "left": "Izq.", "right": "Der.", "gripedge": "BORDE DE PINZA (sentido de alimentación)",
        "along_w": "a lo largo del ancho (X)", "along_h": "a lo largo del alto (Y)", "any": "indistinta", "vertical": "vertical (como dibujada)", "horizontal": "horizontal (como dibujada)",
        "no": "No.", "design": "DISEÑO", "x": "X (mm)", "y": "Y (mm)", "rot": "GIRO", "bbox": "TAMAÑO (mm)", "from": "Posición del vértice inferior izquierdo del rectángulo envolvente de cada caja, medida desde la esquina inferior izquierda del pliego (borde de pinza abajo).",
        "flat": "TAMAÑO DESARROLLADO", "bleedsize": "CON SANGRADO", "gluef": "Pestaña de pegado", "total": "TOTAL", "usable": "ÁREA ÚTIL", "spacing": "SEPARACIÓN ENTRE CAJAS", "page": "de",
        "gen_notes": ["Todas las cotas en milímetros.", "Línea roja: corte. Línea azul discontinua: hendido. Línea turquesa: perforado. Línea verde: sangrado (referencia).",
                      "La fibra del cartón debe correr en el sentido de la flecha morada.", "Verificar con el fabricante el ancho de regla y el calibre antes de fabricar."],
        "dims_int": "MEDIDAS DEL PRODUCTO", "obs": "OBSERVACIONES", "made": "Generado con NestBox", "view3d": "VISTA 3D — CAJA CERRADA", "view3d_open": "VISTA 3D — CAJA ABIERTA", "view3d_flat": "VISTA 3D — CAJA PLANA", "view3d_part": "VISTA 3D — CAJA PARCIALMENTE PLEGADA", "title4": "PRESENTACIÓN DEL PRODUCTO", "closed": "MEDIDAS CERRADAS", "approve": "APROBACIÓN DEL CLIENTE", "sign": "Nombre y firma", "ill": "Imagen ilustrativa de la estructura; no incluye arte ni acabados.", "v_main": "Vista isométrica", "v_front": "Frente", "v_side": "Lateral", "v_top": "Superior", "paper": "Papel", "printscale": "impresión al", "postab": "TABLA DE POSICIONES (esquina inferior izquierda de cada caja, desde la esquina inferior izquierda del pliego)", "desig": "Diseños",
    },
    "en": {
        "client": "CUSTOMER", "product": "PRODUCT", "job": "JOB / PO", "die": "DIE No.", "material": "MATERIAL", "maker": "DIE MAKER",
        "scale": "SCALE", "units": "UNITS", "date": "DATE", "rev": "REV.", "drawn": "DRAWN", "checked": "CHECKED", "approved": "APPROVED", "sheet": "SHEET",
        "title1": "DIE DRAWING — SHEET LAYOUT", "title2": "DIE DRAWING — POSITION TABLE", "title3": "DIE DRAWING — CARTON DETAIL",
        "tol": "GENERAL TOLERANCE", "size": "SHEET SIZE", "up": "UP PER SHEET", "grain_sheet": "SHEET GRAIN", "grain_box": "CARTON GRAIN",
        "cut": "Cut", "crease": "Crease", "perf": "Perforation", "bleed": "Bleed", "groove": "Glue groove",
        "legend": "LEGEND", "notes": "NOTES", "gripper": "Gripper", "tail": "Tail", "left": "Left", "right": "Right", "gripedge": "GRIPPER EDGE (feed direction)",
        "along_w": "along width (X)", "along_h": "along height (Y)", "any": "any", "vertical": "vertical (as drawn)", "horizontal": "horizontal (as drawn)",
        "no": "No.", "design": "DESIGN", "x": "X (mm)", "y": "Y (mm)", "rot": "ROT.", "bbox": "SIZE (mm)", "from": "Lower-left corner of each carton's bounding box, measured from the lower-left corner of the sheet (gripper edge at the bottom).",
        "flat": "FLAT SIZE", "bleedsize": "WITH BLEED", "gluef": "Glue flap", "total": "TOTAL", "usable": "USABLE AREA", "spacing": "SPACING BETWEEN CARTONS", "page": "of",
        "gen_notes": ["All dimensions in millimetres.", "Red: cut. Blue dashed: crease. Teal: perforation. Green: bleed (reference).",
                      "Carton grain must run in the direction of the purple arrow.", "Confirm rule width and board caliper with the die maker before manufacturing."],
        "dims_int": "PRODUCT DIMENSIONS", "obs": "REMARKS", "made": "Generated with NestBox", "view3d": "3D VIEW — CLOSED BOX", "view3d_open": "3D VIEW — OPEN BOX", "view3d_flat": "3D VIEW — FLAT BOX", "view3d_part": "3D VIEW — PARTLY FOLDED BOX", "title4": "PRODUCT PRESENTATION", "closed": "CLOSED SIZE", "approve": "CUSTOMER APPROVAL", "sign": "Name and signature", "ill": "Illustrative image of the structure; artwork and finishes not included.", "v_main": "Isometric view", "v_front": "Front", "v_side": "Side", "v_top": "Top", "paper": "Paper", "printscale": "printed at", "postab": "POSITION TABLE (lower-left corner of each carton, from the lower-left corner of the sheet)", "desig": "Designs",
    },
}


# printed paper (landscape, mm). The drawing is laid out on a virtual A3 page and scaled to fit, so every layout keeps working.
PAPERS = {"a2": ("A2", 594.0, 420.0), "a3": ("A3", 420.0, 297.0), "tabloid": ("Doble carta / Tabloid 11×17 in", 431.8, 279.4), "legal": ("Oficio / Legal 8.5×14 in", 355.6, 215.9),
          "a4": ("A4", 297.0, 210.0), "letter": ("Carta / Letter 8.5×11 in", 279.4, 215.9)}


def _std_scale(w, h, aw, ah):
    for s in STD_SCALES:
        if w * s <= aw and h * s <= ah:
            return s
    return min(aw / w, ah / h)


def _scale_txt(s):
    if s >= 0.999:
        return "1:1"
    r = 1 / s
    return "1:%s" % (("%g" % round(r, 1)))


def _uniq(vals, tol=0.15):
    out = []
    for v in sorted(vals):
        if not out or v - out[-1] > tol:
            out.append(v)
    return out


def _segments(paths, roles, vertical, minlen):
    """Axis-aligned segment coordinates: x for vertical segments, y for horizontal ones."""
    out = []
    for pts, closed, role in paths:
        if role not in roles:
            continue
        q = [tuple(p) for p in pts]
        if closed:
            q = q + [q[0]]
        for a, b in zip(q[:-1], q[1:]):
            if vertical and abs(a[0] - b[0]) < 0.01 and abs(a[1] - b[1]) >= minlen:
                out.append(a[0])
            if not vertical and abs(a[1] - b[1]) < 0.01 and abs(a[0] - b[0]) >= minlen:
                out.append(a[1])
    return out


class _Doc:
    def __init__(self, info, lang, n_pages_hint=1, paper="a3"):
        from reportlab.lib.units import mm
        from reportlab.pdfgen import canvas
        self.mm = mm
        self.t = TXT.get(lang, TXT["es"])
        self.info = info
        self.buf = io.BytesIO()
        self.PW, self.PH = 420.0, 297.0          # virtual page (A3 landscape)
        self.paper_key = paper if paper in PAPERS else "a3"
        self.paper_name, pw, ph = PAPERS[self.paper_key]
        self.k = min(pw / self.PW, ph / self.PH)
        self.offx, self.offy = (pw - self.PW * self.k) / 2, (ph - self.PH * self.k) / 2
        self.c = canvas.Canvas(self.buf, pagesize=(pw * mm, ph * mm))
        self.page = 0
        self.total = 1
        self.c.setTitle((info.get("product") or "Plano de suaje")[:80])

    # ---- primitives (all in mm on the page)
    def line(self, x0, y0, x1, y1):
        m = self.mm
        self.c.line(x0 * m, y0 * m, x1 * m, y1 * m)

    def text(self, x, y, s, size=7, bold=False, align="l", color=(0, 0, 0), rot=0):
        c, m = self.c, self.mm
        c.saveState()
        c.setFillColorRGB(*color)
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        c.translate(x * m, y * m)
        if rot:
            c.rotate(rot)
        {"l": c.drawString, "c": c.drawCentredString, "r": c.drawRightString}[align](0, 0, str(s))
        c.restoreState()

    def arrow(self, x0, y0, x1, y1, head=2.2):
        self.line(x0, y0, x1, y1)
        ang = math.atan2(y1 - y0, x1 - x0)
        for (ax, ay, sgn) in ((x0, y0, 0), (x1, y1, math.pi)):
            for d in (0.4, -0.4):
                self.line(ax, ay, ax + head * math.cos(ang + sgn + d), ay + head * math.sin(ang + sgn + d))

    def dim_h(self, xa, xb, y, label, ext_from=None, size=6.5, above=True):
        """Horizontal dimension between page x xa..xb at page y."""
        c = self.c
        c.saveState(); c.setStrokeColorRGB(.2, .2, .2); c.setLineWidth(0.18)
        if ext_from is not None:
            for x in (xa, xb):
                self.line(x, ext_from, x, y + (1.2 if y > ext_from else -1.2))
        self.arrow(xa, y, xb, y, 1.8) if abs(xb - xa) > 5 else self.line(xa - 1.5, y, xb + 1.5, y)
        c.restoreState()
        if label:
            self.text((xa + xb) / 2, y + (0.9 if above else -2.6), label, size, align="c")

    def dim_v(self, ya, yb, x, label, ext_from=None, size=6.5, left=True):
        c = self.c
        c.saveState(); c.setStrokeColorRGB(.2, .2, .2); c.setLineWidth(0.18)
        if ext_from is not None:
            for y in (ya, yb):
                self.line(ext_from, y, x + (1.2 if x > ext_from else -1.2), y)
        self.arrow(x, ya, x, yb, 1.8) if abs(yb - ya) > 5 else self.line(x, ya - 1.5, x, yb + 1.5)
        c.restoreState()
        if label:
            self.text(x + (-0.9 if left else 2.6), (ya + yb) / 2, label, size, align="c", rot=90)

    # ---- page furniture
    def new_page(self, title):
        if self.page:
            self.c.showPage()
        self.page += 1
        c, m = self.c, self.mm
        c.translate(self.offx * m, self.offy * m); c.scale(self.k, self.k)
        c.setStrokeColorRGB(0, 0, 0); c.setLineWidth(0.6)
        c.rect(8 * m, 8 * m, (self.PW - 16) * m, (self.PH - 16) * m)
        self.text(14, self.PH - 15, title, 12, bold=True)
        self.title_block()

    def title_block(self):
        c, m, t, I = self.c, self.mm, self.t, self.info
        x0, y0, w, h = self.PW - 8 - 190, 8, 190, 52
        c.setLineWidth(0.5); c.setStrokeColorRGB(0, 0, 0)
        c.rect(x0 * m, y0 * m, w * m, h * m)
        rows = [h - 13, h - 26, h - 39]          # row dividers (from the bottom)
        for r in rows:
            self.line(x0, y0 + r, x0 + w, y0 + r)
        # row 1 (top): client | product
        cells = [
            (0, 0, 95, 13, t["client"], I.get("client", ""), 9, True), (95, 0, 95, 13, t["product"], I.get("product", ""), 9, True),
        ]
        grid_y = [y0 + h - 13, y0 + h - 26, y0 + h - 39, y0]
        # lay out three info rows + bottom row
        def cell(cx, rowtop, cw, ch, label, value, size=8, bold=False):
            self.line(x0 + cx, rowtop, x0 + cx, rowtop - ch)
            self.text(x0 + cx + 1.2, rowtop - 3.2, label, 4.6, color=(.35, .35, .35))
            v = str(value or "")
            mx = int(cw * 1.9 / (size / 7.0))
            self.text(x0 + cx + 1.2, rowtop - ch + 2.6, v[:mx], size, bold=bold)
        top = y0 + h
        cell(0, top, 95, 13, t["client"], I.get("client"), 9, True); cell(95, top, 95, 13, t["product"], I.get("product"), 9, True)
        cell(0, top - 13, 63, 13, t["job"], I.get("job")); cell(63, top - 13, 63, 13, t["die"], I.get("die_no")); cell(126, top - 13, 64, 13, t["maker"], I.get("maker"))
        cell(0, top - 26, 95, 13, t["material"], I.get("material")); cell(95, top - 26, 47, 13, t["scale"], getattr(self, "scale_txt", "")); cell(142, top - 26, 48, 13, t["tol"], I.get("tol", "± 0.2 mm"))
        cell(0, top - 39, 32, 13, t["drawn"], I.get("drawn")); cell(32, top - 39, 32, 13, t["checked"], I.get("checked")); cell(64, top - 39, 32, 13, t["approved"], I.get("approved"))
        cell(96, top - 39, 22, 13, t["rev"], I.get("rev", "A")); cell(118, top - 39, 36, 13, t["date"], I.get("date") or datetime.date.today().isoformat())
        cell(154, top - 39, 18, 13, t["units"], "mm"); cell(172, top - 39, 18, 13, t["sheet"], f"{self.page} {t['page']} {self.total}")
        self.text(self.PW - 10, 9.6, t["made"], 4.5, align="r", color=(.45, .45, .45))
        self.text(12, 10.4, f"{t['paper']}: {self.paper_name} · {t['printscale']} {self.k * 100:.0f} %", 4.5, color=(.45, .45, .45))
        self.tb = (x0, y0, w, h)

    def finish(self):
        self.c.showPage(); self.c.save()
        return self.buf.getvalue()


def _draw_paths(d, tf, scale_fn, roles=("bleed", "groove", "perf", "crease", "cut"), lw_cut=0.5):
    c = d.c
    dash = {"cut": None, "crease": (3, 1.5), "perf": (1, 1), "bleed": (0.8, 0.8), "groove": None}
    for role in roles:
        c.setStrokeColorRGB(*_rgb(COLORS[role])); c.setLineWidth(lw_cut if role == "cut" else 0.28)
        c.setDash(*dash[role]) if dash[role] else c.setDash()
        for pts, closed, r in tf():
            if r != role:
                continue
            p = c.beginPath(); q = scale_fn(pts)
            p.moveTo(*q[0])
            for pt in q[1:]:
                p.lineTo(*pt)
            if closed:
                p.close()
            c.drawPath(p, stroke=1, fill=0)
    c.setDash()


def die_plan_pdf(L, info: dict, lang: str = "es") -> bytes:
    from reportlab.lib.units import mm
    from shapely import affinity
    from .nesting import rot_geom

    import base64
    from reportlab.lib.utils import ImageReader
    D = _Doc(info, lang, paper=str(info.get("paper") or "a3"))
    t, c = D.t, D.c
    imgs = {}
    for im in info.get("images") or []:
        try:
            raw = base64.b64decode(im["data"].split(",")[-1])
            imgs[(int(im["design"]), im["view"])] = ImageReader(io.BytesIO(raw))
        except Exception:  # noqa: BLE001 - a bad image never breaks the drawing
            pass

    def put_img(key, x0, y0, x1, y1, valign="c"):
        """Draw the image inside the box (x0,y0)-(x1,y1) mm keeping its aspect; returns the drawn rectangle or None."""
        ir = imgs.get(key)
        if ir is None:
            return None
        iw, ih = ir.getSize()
        k = min((x1 - x0) / iw, (y1 - y0) / ih)
        w, h = iw * k, ih * k
        x = x0 + ((x1 - x0) - w) / 2
        y = y1 - h if valign == "t" else y0 + ((y1 - y0) - h) / 2
        c.drawImage(ir, x * mm, y * mm, w * mm, h * mm)
        return x, y, w, h
    s = L.spec
    W, H = s.width, s.height
    ux0, uy0, ux1, uy1 = s.usable()
    ndes = len(L.designs)
    nrows = len(L.placements)
    same = str(info.get("pos_table") or "same") == "same" and nrows <= 34
    cust = bool(info.get("customer")) and any(k[1] == "main" for k in imgs)
    D.total = (1 if same else 2) + (1 if info.get("die_spec_on", True) else 0) + ndes + (ndes if cust else 0)
    TW = 92.0                                   # width of the position table strip when it sits on the layout sheet

    # ------------------------------------------------------------ page 1: sheet layout
    ax0, ay0, ax1, ay1 = 26.0, 70.0, D.PW - 22.0 - (TW + 8 if same else 0), D.PH - 26.0
    sc = min((ax1 - ax0) / W, (ay1 - ay0) / H)
    D.scale_txt = _scale_txt(sc * D.k)
    D.new_page(t["title1"])
    ox = ax0 + ((ax1 - ax0) - W * sc) / 2; oy = ay0 + ((ay1 - ay0) - H * sc) / 2
    X = lambda x: ox + x * sc
    Y = lambda y: oy + y * sc
    c.setFillColorRGB(.95, .95, .95); c.rect(X(0) * mm, Y(0) * mm, W * sc * mm, H * sc * mm, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1); c.rect(X(ux0) * mm, Y(uy0) * mm, (ux1 - ux0) * sc * mm, (uy1 - uy0) * sc * mm, stroke=0, fill=1)
    c.setStrokeColorRGB(.4, .4, .4); c.setLineWidth(0.5); c.rect(X(0) * mm, Y(0) * mm, W * sc * mm, H * sc * mm, stroke=1, fill=0)
    c.setDash(2, 2); c.setLineWidth(0.25); c.rect(X(ux0) * mm, Y(uy0) * mm, (ux1 - ux0) * sc * mm, (uy1 - uy0) * sc * mm, stroke=1, fill=0); c.setDash()
    # cartons
    for role_set in (("bleed", "groove", "perf", "crease", "cut"),):
        for pl in L.placements:
            _draw_paths(D, lambda pl=pl: L.designs[pl.design].paths, lambda pts, pl=pl: [(X(x) * mm, Y(y) * mm) for x, y in transform(pts, pl)], role_set)
    # numbers + grain arrows
    for i, pl in enumerate(L.placements, 1):
        cen = affinity.translate(rot_geom(L.designs[pl.design].cut_sil, pl.rot), pl.tx, pl.ty).representative_point()
        D.text(X(cen.x), Y(cen.y) - 1.2, L.label(i - 1, sum(1 for q in L.placements[:i] if q.design == pl.design)), max(6, min(12, 14 * sc)), bold=True, align="c", color=(.35, .35, .35))
    c.saveState(); c.setStrokeColorRGB(.49, .23, .93); c.setLineWidth(0.7)
    for m_ in grain_marks(L):
        if m_[0] == "sheet":
            continue
        cx, cy, dx, dy = m_; a = 9
        D.arrow(X(cx) - dx * a, Y(cy) - dy * a + 5 * (1 if dx else 0) * 0, X(cx) + dx * a, Y(cy) + dy * a, 2.2)
    c.restoreState()
    # sheet grain arrow outside the sheet (left or top)
    sg = L.opts.sheet_grain
    c.saveState(); c.setStrokeColorRGB(.49, .23, .93); c.setLineWidth(0.8)
    if sg == "w":
        D.arrow(X(W * .25), Y(H) + 9.5, X(W * .75), Y(H) + 9.5, 2.6); D.text(X(W / 2), Y(H) + 11.2, f"{t['grain_sheet']}", 7, True, "c", (.49, .23, .93))
    elif sg == "h":
        D.arrow(X(W) + 17, Y(H * .25), X(W) + 17, Y(H * .75), 2.6); D.text(X(W) + 20.5, Y(H / 2), f"{t['grain_sheet']}", 7, True, "c", (.49, .23, .93), rot=90)
    c.restoreState()
    # overall dimensions + margins
    yt = Y(H) + 5.5 if sg != "w" else Y(H) + 5.5
    D.dim_h(X(0), X(W), Y(0) - 7, f"{W:g}", ext_from=Y(0) - 0.5)
    D.dim_v(Y(0), Y(H), X(0) - 8, f"{H:g}", ext_from=X(0) - 0.5)
    D.text(X(W / 2), Y(0) - 3.6 - 6.5, t["gripedge"], 6, True, "c")
    ml = [(t["gripper"], s.gripper, X(W / 2), Y(s.gripper / 2)), (t["tail"], s.tail, X(W / 2), Y(H - s.tail / 2))]
    for nm, v, zx, zy in ml:
        if v > 0:
            D.text(zx, zy - 1, f"{nm} {v:g}", 6, align="c", color=(.4, .4, .4))
    if s.left > 0:
        D.text(X(s.left / 2), Y(H / 2), f"{t['left']} {s.left:g}", 6, align="c", color=(.4, .4, .4), rot=90)
    if s.right > 0:
        D.text(X(W - s.right / 2), Y(H / 2), f"{t['right']} {s.right:g}", 6, align="c", color=(.4, .4, .4), rot=90)
    # legend + notes (bottom-left block)
    lx, ly = 14.0, 56.0
    D.text(lx, ly, t["legend"], 6.5, True)
    for i, role in enumerate(("cut", "crease", "perf", "bleed")):
        yy = ly - 5 - i * 4.6
        c.saveState(); c.setStrokeColorRGB(*_rgb(COLORS[role])); c.setLineWidth(0.8)
        c.setDash(*{"crease": (3, 1.5), "perf": (1, 1), "bleed": (0.8, 0.8)}.get(role, ())) if role != "cut" else c.setDash()
        D.line(lx, yy + 0.8, lx + 14, yy + 0.8); c.restoreState(); D.text(lx + 17, yy, t[role], 6.5)
    nx = 70.0
    D.text(nx, ly, t["notes"], 6.5, True)
    notes = list(t["gen_notes"])
    if info.get("notes"):
        notes += [n for n in str(info["notes"]).splitlines() if n.strip()]
    import textwrap
    lines = []
    for i, n in enumerate(notes):
        wr = textwrap.wrap(f"{i + 1}. {n}", 66)
        lines += [wr[0]] + ["    " + x for x in wr[1:]]
    for i, ln in enumerate(lines[:10]):
        D.text(nx, ly - 5 - i * 3.9, ln, 6)
    # key data (right of notes, left of title block)
    st = L.stats
    kx = 152.0
    D.text(kx, ly, "DATOS" if lang == "es" else "DATA", 6.5, True)
    gtxt = {"any": t["any"], "w": t["along_w"], "h": t["along_h"]}.get(sg, sg)
    kv = [(t["size"], f"{W:g} × {H:g} mm"), (t["usable"], f"{ux1 - ux0:g} × {uy1 - uy0:g} mm"), (t["up"], str(st["cartons_per_sheet"])),
          (t["spacing"], f"{L.opts.gap:g} mm"), (t["grain_sheet"], gtxt)]
    for i, (k, v) in enumerate(kv):
        D.text(kx, ly - 5 - i * 4.6, f"{k}:", 6); D.text(kx + 36, ly - 5 - i * 4.6, v[:26], 6.5, True)

    if same:
        tx0, ty = D.PW - 22.0 - TW, ay1 - 2.0
        D.text(tx0, ty + 3.2, "TABLA DE POSICIONES" if lang == "es" else "POSITION TABLE", 6.8, True)
        D.text(tx0, ty - 0.6, "Esquina inf. izq. de cada caja, desde la esquina inf. izq. del pliego (mm)" if lang == "es" else "Lower-left corner of each carton from the sheet's lower-left corner (mm)", 4.2, color=(.35, .35, .35))
        cwp = [13, 19, 19, 29, 12]
        c.setStrokeColorRGB(.3, .3, .3); c.setLineWidth(0.2); c.setDash()
        head = [t["no"], "X", "Y", t["bbox"], t["rot"]]
        ty -= 5.5
        c.setFillColorRGB(.9, .9, .9); c.rect(tx0 * mm, (ty - 1.5) * mm, sum(cwp) * mm, 5.2 * mm, stroke=0, fill=1); c.setFillColorRGB(0, 0, 0)
        xx = tx0
        for h_, w_ in zip(head, cwp):
            D.text(xx + 1, ty, h_, 5.4, True); xx += w_
        for i, pl in enumerate(L.placements, 1):
            g = affinity.translate(rot_geom(L.designs[pl.design].cut_sil, pl.rot), pl.tx, pl.ty)
            bx0, by0, bx1, by1 = g.bounds
            vals = [L.label(i - 1, sum(1 for q in L.placements[:i] if q.design == pl.design)), f"{bx0:.1f}", f"{by0:.1f}", f"{bx1 - bx0:.1f} × {by1 - by0:.1f}", f"{pl.rot % 360:g}°"]
            yy = ty - 5.0 - (i - 1) * 4.6; xx = tx0
            D.line(tx0, yy - 1.3, tx0 + sum(cwp), yy - 1.3)
            for v, w_ in zip(vals, cwp):
                D.text(xx + 1, yy, v, 5.8); xx += w_
        if ndes > 1:
            yy = ty - 5.0 - nrows * 4.6 - 4
            D.text(tx0, yy, t["desig"] + ":", 5.8, True)
            for di, dd in enumerate(L.designs):
                D.text(tx0, yy - 4.4 * (di + 1), f"{chr(65 + di)} = {dd.name[:40]}", 5.6)

    # ------------------------------------------------------------ page 2 (only when the table does not go on the layout sheet): positions table
    if not same:
        D.scale_txt = "—"
        D.new_page(t["title2"])
        D.text(14, D.PH - 22, t["from"], 6.5, color=(.3, .3, .3))
        head = [t["no"], t["design"], t["x"], t["y"], t["bbox"], t["rot"]]
        cw = [14, 70, 24, 24, 38, 18]
        rows = []
        for i, pl in enumerate(L.placements, 1):
            g = affinity.translate(rot_geom(L.designs[pl.design].cut_sil, pl.rot), pl.tx, pl.ty)
            bx0, by0, bx1, by1 = g.bounds
            rows.append([L.label(i - 1, sum(1 for q in L.placements[:i] if q.design == pl.design)), L.designs[pl.design].name[:34], f"{bx0:.1f}", f"{by0:.1f}", f"{bx1 - bx0:.1f} × {by1 - by0:.1f}", f"{pl.rot % 360:g}°"])
        colw = sum(cw)
        per_col = 38
        ncols = max(1, math.ceil(len(rows) / per_col)); ncols = min(ncols, 2)
        ty0 = D.PH - 32
        for k in range(ncols):
            chunk = rows[k * per_col:(k + 1) * per_col]
            bx = 14 + k * (colw + 8)
            xx = bx
            D.text(bx, ty0, "", 6)
            c.setFillColorRGB(.9, .9, .9); c.rect(bx * mm, (ty0 - 1.5) * mm, colw * mm, 5.2 * mm, stroke=0, fill=1)
            for h_, w_ in zip(head, cw):
                D.text(xx + 1, ty0, h_, 5.6, True); xx += w_
            for ri, row in enumerate(chunk):
                yy = ty0 - 5.2 - ri * 4.8; xx = bx
                D.line(bx, yy - 1.4, bx + colw, yy - 1.4)
                for v, w_ in zip(row, cw):
                    D.text(xx + 1, yy, v, 6.2); xx += w_
        if len(rows) > per_col * 2:
            D.text(14, 66, f"… {len(rows) - per_col * 2} " + ("más: ver CSV" if lang == "es" else "more: see CSV"), 6.5)
        # carton data per design
        D.text(14, 66 if len(rows) <= per_col * 2 else 62, "", 6)


    # ------------------------------------------------------------ die specification sheet, in the die maker's own vocabulary
    if info.get("die_spec_on", True):
        es = lang == "es"
        DS = [("cut", "CORTE" if es else "CUT"), ("crease", "DOBLEZ" if es else "CREASE"), ("half", "MEDIO CORTE" if es else "HALF CUT"), ("glue", "GLUE FLAP"),
              ("perfA", "PERFORADO A" if es else "PERFORATION A"), ("perfB", "PERFORADO B" if es else "PERFORATION B"), ("perfC", "PERFORADO C" if es else "PERFORATION C"),
              ("precut", "PRECORTE" if es else "PRE-CUT"), ("caliper", "CALIBRE" if es else "CALIPER"), ("board", "MADERA" if es else "DIE BOARD"),
              ("gripper", "PINZA" if es else "GRIPPER"), ("punch", "SACABOCADOS" if es else "PUNCHES")]
        spec = {k: str(v)[:60] for k, v in (info.get("die_spec") or {}).items()}
        D.scale_txt = ""
        D.new_page("FICHA TÉCNICA DEL SUAJE" if es else "DIE SPECIFICATION SHEET")
        x0_, y0_ = 14.0, D.PH - 28.0
        D.text(x0_, y0_, "DATOS PARA EL FABRICANTE DEL SUAJE" if es else "DATA FOR THE DIE MAKER", 8, True)
        rh = 8.2; cw1, cw2 = 52.0, 100.0
        c.setStrokeColorRGB(.2, .2, .2); c.setLineWidth(0.3); c.setDash()
        for i, (k, lab) in enumerate(DS):
            yy = y0_ - 5 - (i + 1) * rh
            c.setFillColorRGB(.93, .93, .93); c.rect(x0_ * mm, yy * mm, cw1 * mm, rh * mm, stroke=1, fill=1); c.setFillColorRGB(0, 0, 0)
            c.rect((x0_ + cw1) * mm, yy * mm, cw2 * mm, rh * mm, stroke=1, fill=0)
            D.text(x0_ + 2, yy + 2.5, lab, 8, True); D.text(x0_ + cw1 + 2, yy + 2.5, spec.get(k) or "n/a", 8.5)
        # metres of rule per type: what the die maker bends and cuts
        rx = x0_ + cw1 + cw2 + 22
        D.text(rx, y0_, "METROS DE REGLA POR DISEÑO" if es else "RULE LENGTH PER DESIGN", 8, True)
        types = [("cut", "CORTE" if es else "CUT"), ("crease", "DOBLEZ" if es else "CREASE"), ("perf", "PERFORADO" if es else "PERFORATION"), ("groove", "ZURCOS PEGADO" if es else "GLUE GROOVES")]
        cws = [62.0] + [28.0] * len(types)
        def plen(pts, closed):
            a = np.array(pts, float); d = np.diff(a, axis=0); n = float(np.hypot(d[:, 0], d[:, 1]).sum())
            return n + (float(np.hypot(*(a[0] - a[-1]))) if closed and len(a) > 2 else 0.0)
        yy = y0_ - 5 - rh
        c.setFillColorRGB(.85, .85, .85); c.rect(rx * mm, yy * mm, sum(cws) * mm, rh * mm, stroke=1, fill=1); c.setFillColorRGB(0, 0, 0)
        xx = rx; D.text(xx + 2, yy + 2.5, ("DISEÑO × CAJAS" if es else "DESIGN × CARTONS"), 7, True); xx += cws[0]
        for (k, lab), w_ in zip(types, cws[1:]):
            D.text(xx + 2, yy + 2.5, lab + " (m)", 6.6, True); xx += w_
        tot = {k: 0.0 for k, _l in types}
        for di, dsg in enumerate(L.designs):
            n = sum(1 for pl in L.placements if pl.design == di)
            per = {k: 0.0 for k, _l in types}
            for pts, cl, r in dsg.paths:
                if r in per and len(pts) > 1:
                    per[r] += plen(pts, cl)
            yy -= rh
            c.rect(rx * mm, yy * mm, sum(cws) * mm, rh * mm, stroke=1, fill=0)
            D.text(rx + 2, yy + 2.5, f"{chr(65 + di)}: {dsg.name[:22]} × {n}", 7); xx = rx + cws[0]
            for (k, _l), w_ in zip(types, cws[1:]):
                v = per[k] * n / 1000.0; tot[k] += v; D.text(xx + 2, yy + 2.5, f"{v:.2f}", 8); xx += w_
        yy -= rh
        c.setFillColorRGB(.93, .93, .93); c.rect(rx * mm, yy * mm, sum(cws) * mm, rh * mm, stroke=1, fill=1); c.setFillColorRGB(0, 0, 0)
        D.text(rx + 2, yy + 2.5, "TOTAL EN EL SUAJE" if es else "TOTAL ON THE DIE", 7, True); xx = rx + cws[0]
        for (k, _l), w_ in zip(types, cws[1:]):
            D.text(xx + 2, yy + 2.5, f"{tot[k]:.2f}", 8.5, True); xx += w_
        D.text(rx, yy - 6, ("Longitud de trazo medida en el dibujo; la regla real incluye muescas y puentes. Confirmar con el fabricante." if es else
                            "Length measured on the drawing; real rule includes notches and bridges. Confirm with the die maker."), 5.4, color=(.35, .35, .35))
        D.text(x0_, y0_ - 5 - (len(DS) + 1) * rh - 4, ("Alto de regla en pulgadas. El doblez va más bajo que el corte según el calibre del cartón." if es else
                                                       "Rule height in inches. The crease rule sits lower than the cut rule according to the board caliper."), 5.6, color=(.35, .35, .35))

    # ------------------------------------------------------------ pages 3..: carton detail with true dimensions
    for di, dsg in enumerate(L.designs):
        paths = [(np.array(p), cl, r) for p, cl, r in dsg.paths]
        net = [(p, cl, r) for p, cl, r in paths if r in ("cut", "crease", "perf", "groove")]
        allp = np.vstack([p for p, _cl, r in net if r == "cut"]) if any(r == "cut" for _p, _c, r in net) else np.vstack([p for p, _c, _r in net])
        x0, y0 = allp.min(0); x1, y1 = allp.max(0); w, h = x1 - x0, y1 - y0
        dx = D.PW - 8 - 190 - 14
        ax0, ay0, ax1, ay1 = 52.0, 68.0, D.PW - 42.0, D.PH - 34.0
        scd_real = _std_scale(w, h, (ax1 - ax0) * D.k, (ay1 - ay0) * D.k)
        scd = scd_real / D.k
        D.scale_txt = _scale_txt(scd_real)
        D.new_page(t["title3"] + (f"  —  {dsg.name}" if ndes > 1 else ""))
        px0 = ax0 + ((ax1 - ax0) - w * scd) / 2; py0 = ay0 + ((ay1 - ay0) - h * scd) / 2
        PX = lambda x: px0 + (x - x0) * scd
        PY = lambda y: py0 + (y - y0) * scd
        _draw_paths(D, lambda: paths, lambda pts: [(PX(x) * mm, PY(y) * mm) for x, y in pts], ("bleed", "groove", "perf", "crease", "cut"), 0.6)
        # dimension chains (true panel / flap / glue-flap dimensions)
        def chain_h(levels, yline, up):
            lv = _uniq(levels)
            for a, b in zip(lv[:-1], lv[1:]):
                lab = f"{b - a:.1f}".rstrip("0").rstrip(".") if (b - a) * scd >= 4.5 else ""
                D.dim_h(PX(a), PX(b), yline, lab, ext_from=(PY(y1) + 0.8 if up else PY(y0) - 0.8), above=up)
        def chain_v(levels, xline, left):
            lv = _uniq(levels)
            for a, b in zip(lv[:-1], lv[1:]):
                lab = f"{b - a:.1f}".rstrip("0").rstrip(".") if (b - a) * scd >= 4.5 else ""
                D.dim_v(PY(a), PY(b), xline, lab, ext_from=(PX(x0) - 0.8 if left else PX(x1) + 0.8), left=left)
        xs_top = [x0, x1] + _segments(net, ("crease",), True, 0.2 * h)
        xs_bot = [x0, x1] + _segments(net, ("cut", "crease"), True, 4.0)
        ys_left = [y0, y1] + _segments(net, ("crease", "perf"), False, 0.2 * w)
        ys_right = [y0, y1] + _segments(net, ("cut",), False, 4.0)
        chain_h(xs_top, PY(y1) + 6, True); chain_h(xs_bot, PY(y0) - 6, False)
        chain_v(ys_left, PX(x0) - 6, True); chain_v(ys_right, PX(x1) + 6, False)
        D.dim_h(PX(x0), PX(x1), PY(y1) + 14, f"{w:.1f}".rstrip("0").rstrip("."), ext_from=PY(y1) + 0.8)
        D.dim_h(PX(x0), PX(x1), PY(y0) - 14, "", ext_from=None) if False else None
        D.dim_v(PY(y0), PY(y1), PX(x0) - 14, f"{h:.1f}".rstrip("0").rstrip("."), ext_from=PX(x0) - 0.8)
        # grain arrow of the carton
        g = dsg.carton_grain
        if g in ("x", "y"):
            cxm, cym = PX((x0 + x1) / 2), PY((y0 + y1) / 2)
            c.saveState(); c.setStrokeColorRGB(.49, .23, .93); c.setLineWidth(0.9)
            if g == "x":
                D.arrow(cxm - 18, cym, cxm + 18, cym, 3)
            else:
                D.arrow(cxm, cym - 18, cxm, cym + 18, 3)
            c.restoreState()
            D.text(cxm + (0 if g == "x" else 6), cym + (4 if g == "x" else 0), f"{t['grain_box']}", 6.5, True, "c", (.49, .23, .93), rot=0 if g == "x" else 90)
        # closed-box view (die maker copy): right of the dieline if it fits, else left
        if info.get("inset") and (di, "main") in imgs:
            gap_ = 24.0
            rx0, rx1 = PX(x1) + gap_, D.PW - 22.0
            lx0, lx1 = 14.0, PX(x0) - 30.0
            bx0_, bx1_ = (rx0, rx1) if rx1 - rx0 >= 55 else ((lx0, lx1) if lx1 - lx0 >= 55 else (None, None))
            if bx0_ is not None:
                by0_, by1_ = 72.0, D.PH - 40.0
                D.text(bx0_, by1_ + 4, t.get("view3d_" + str(info.get("pose") or "closed"), t["view3d"]), 6.5, True)
                r_ = put_img((di, "main"), bx0_, by0_, min(bx1_, bx0_ + 130), by1_ - 2, valign="t")
                if r_ and info.get("dims"):
                    D.text(bx0_, r_[1] - 5, f"{t['closed']}: {str(info['dims'])[:60]}", 6)
        # data block (left-bottom)
        bl = [(t["flat"], f"{w:.1f} × {h:.1f} mm")]
        bb = [p for p, _c, r in paths if r == "bleed"]
        if bb:
            ball = np.vstack(bb); bl.append((t["bleedsize"], f"{ball[:, 0].max() - ball[:, 0].min():.1f} × {ball[:, 1].max() - ball[:, 1].min():.1f} mm"))
        bl.append((t["grain_box"], {"x": t["horizontal"], "y": t["vertical"]}.get(g, t["any"])))
        if info.get("dims"):
            bl.append((t["dims_int"], str(info["dims"])))
        for i, (k, v) in enumerate(bl):
            D.text(14, 56 - i * 5.2, f"{k}:", 6.5); D.text(60, 56 - i * 5.2, v[:70], 7, True)
    # ------------------------------------------------------------ customer presentation sheets (closed box, several views)
    if cust:
        for di, dsg in enumerate(L.designs):
            if (di, "main") not in imgs:
                continue
            D.scale_txt = "—"
            D.new_page(t["title4"] + (f"  —  {dsg.name}" if ndes > 1 else ""))
            top, bot = D.PH - 24.0, 68.0
            put_img((di, "main"), 16, bot, 262, top, valign="c")
            cx0, cw_, ch_ = 276.0, 130.0, (top - bot - 12) / 3
            for vi, vk in enumerate(("front", "side", "top")):
                y1_ = top - vi * (ch_ + 6)
                if (di, vk) in imgs:
                    put_img((di, vk), cx0, y1_ - ch_ + 7, cx0 + cw_, y1_, valign="c")
                    D.text(cx0, y1_ - ch_ + 3, t["v_" + vk], 6, True, color=(.35, .35, .35))
            D.text(16, bot - 6, t["v_main"], 6, True, color=(.35, .35, .35))
            kv = [(t["product"], info.get("product") or dsg.name)]
            if info.get("dims"):
                kv.append((t["closed"], str(info["dims"])))
            if info.get("material"):
                kv.append((t["material"], str(info["material"])))
            for i_, (k_, v_) in enumerate(kv):
                D.text(16, 52 - i_ * 5.4, f"{k_}:", 6.5); D.text(52, 52 - i_ * 5.4, str(v_)[:80], 7.5, True)
            D.text(16, 52 - len(kv) * 5.4 - 3, t["ill"], 5.2, color=(.45, .45, .45))
            D.text(16, 26, t["approve"], 6.5, True)
            D.line(16, 20, 120, 20); D.text(16, 16.8, t["sign"], 5, color=(.4, .4, .4))
            D.line(130, 20, 190, 20); D.text(130, 16.8, t["date"].capitalize(), 5, color=(.4, .4, .4))
    return D.finish()
