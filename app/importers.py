"""Importers: SVG, PDF (vector) and DXF -> Dieline (paths grouped by layer/colour/dash)."""
from __future__ import annotations

import io
import math
import os
import tempfile
import uuid
import xml.etree.ElementTree as ET

import numpy as np

from .geometry import DPath, Dieline, Group, UNIT_MM, guess_role, hex_to_rgb, infer_roles


class ImportError_(ValueError):
    pass


def load_dieline(filename: str, data: bytes) -> Dieline:
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".svg":
        d = _load_svg(data)
    elif ext == ".pdf":
        d = _load_pdf(data)
    elif ext == ".ai":
        # Illustrator saves .ai as a PDF under the hood whenever "PDF compatibility" is on when
        # saving (the default in current Illustrator versions), so the very same PDF reader opens
        # it — pymupdf doesn't care about the extension. If that option was turned off, the file is
        # Adobe's native/legacy AI format instead, which isn't PDF, so it fails the same way an
        # unrelated non-PDF file would, with a clearer error for people re-exporting from Illustrator.
        try:
            d = _load_pdf(data)
        except Exception as e:
            raise ImportError_(
                "Could not read this .ai file as PDF. In Illustrator, make sure \"Create PDF "
                "Compatible File\" is checked when saving (File > Save As > Illustrator Options), "
                "then re-export, or save/export as PDF, SVG or DXF instead."
            ) from e
        d.source = "ai"
    elif ext == ".dxf":
        d = _load_dxf(data)
    else:
        raise ImportError_("Unsupported file type. Upload an SVG, PDF, AI or DXF file.")
    d.id = uuid.uuid4().hex[:12]
    d.name = os.path.splitext(os.path.basename(filename))[0] or "dieline"
    if not d.paths:
        raise ImportError_("No vector lines were found in the file. (Raster images are not supported.)")
    for g in d.groups.values():
        g.names = g.names.strip()
    try:
        infer_roles(d)
    except Exception as e:  # never block an upload because of the heuristics
        d.warnings.append(f"Automatic line detection failed ({e}); assign the roles manually.")
    if not any(g.role == "cut" for g in d.groups.values()):
        d.warnings.append("No layer was recognised as 'cut'. Please assign the cut role to the right layer.")
    return d


# --------------------------------------------------------------------------- helpers
class _Collector:
    def __init__(self):
        self.paths: list[DPath] = []
        self.groups: dict[str, Group] = {}

    def add(self, pts, closed, key, label, color, dashed, names=""):
        pts = np.asarray(pts, dtype=float)
        if len(pts) < 2:
            return
        # drop zero-length / duplicate consecutive points
        keep = np.r_[True, np.any(np.abs(np.diff(pts, axis=0)) > 1e-9, axis=1)]
        pts = pts[keep]
        if len(pts) < 2:
            return
        if closed and not np.allclose(pts[0], pts[-1]):
            pts = np.vstack([pts, pts[0]])
        if len(pts) >= 3 and np.allclose(pts[0], pts[-1]):
            closed = True
        g = self.groups.get(key)
        if g is None:
            rgb = hex_to_rgb(color) if color else None
            role, locked = guess_role(f"{names} {label}", rgb, dashed)
            g = Group(key=key, label=label, color=color or "#000000", dashed=dashed,
                      role=role, names=names, locked=locked)
            self.groups[key] = g
        elif names and names not in g.names:
            g.names += f" {names}"
        g.count += 1
        g.length += float(np.sum(np.hypot(*np.diff(pts, axis=0).T)))
        self.paths.append(DPath(pts=pts, closed=bool(closed), group=key))


def _bezier(p0, p1, p2, p3, n):
    t = np.linspace(0, 1, n)[:, None]
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * (t ** 2) * p2 + (t ** 3) * p3


def _hex(r, g, b):
    return "#%02x%02x%02x" % (int(round(r)), int(round(g)), int(round(b)))


# --------------------------------------------------------------------------- SVG
def _load_svg(data: bytes) -> Dieline:
    from svgelements import SVG, Close, Move, Path, Shape

    if b"<!ENTITY" in data:
        raise ImportError_("SVG files with entity declarations are not supported.")
    # Keep the file's own drawing units (user units) so the unit selector means what it says:
    # strip width/height from the root tag when a viewBox exists and work out mm-per-user-unit.
    import re

    LEN = re.compile(r"^\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*(mm|cm|in|pt|pc|px|q)?\s*$", re.I)
    PHYS = {"mm": 1.0, "cm": 10.0, "in": 25.4, "pt": 25.4 / 72, "pc": 25.4 / 6, "px": 25.4 / 96, "q": 0.25, None: 25.4 / 96}

    def parse_len(v):
        m = LEN.match(v or "")
        return (float(m.group(1)) * PHYS[(m.group(2) or "").lower() or None]) if m else None

    try:
        root = ET.fromstring(data)
    except ET.ParseError as e:
        raise ImportError_(f"Invalid SVG: {e}")
    warnings = []
    unit_mm = 25.4 / 96  # CSS pixel
    kw = {"reify": True, "ppi": 96.0}
    vb = root.get("viewBox")
    parts = []
    if vb:
        try:
            parts = [float(x) for x in vb.replace(",", " ").split()]
        except ValueError:
            parts = []
    if len(parts) == 4 and parts[2] > 0 and parts[3] > 0:
        w_mm = parse_len(root.get("width"))
        if w_mm:
            unit_mm = w_mm / parts[2]
        else:
            warnings.append("The SVG does not declare a physical size; assumed 96 dpi pixels. Adjust the units if the size is wrong.")
        m = re.search(rb"<svg\b[^>]*>", data)
        if m:
            tag = re.sub(rb"\s(?:width|height)\s*=\s*(?:\"[^\"]*\"|'[^']*')", b"", m.group(0))
            data = data[:m.start()] + tag + data[m.end():]
            kw.update(width=parts[2], height=parts[3])
    elif not (parse_len(root.get("width")) and parse_len(root.get("height"))):
        warnings.append("The SVG does not declare a size; assumed 96 dpi pixels. Adjust the units if the size is wrong.")
    svg = SVG.parse(io.BytesIO(data), **kw)

    col = _Collector()
    for e in svg.elements():
        if not isinstance(e, Shape):
            continue
        if e.values.get("visibility") == "hidden" or e.values.get("display") == "none":
            continue
        stroke = getattr(e, "stroke", None)
        if stroke is None or stroke.value is None or getattr(stroke, "alpha", 255) == 0:
            continue  # filled-only artwork is ignored
        color = stroke.hex[:7] if stroke.hex else "#000000"
        dash = e.values.get("stroke-dasharray")
        dashed = False
        if dash and str(dash).strip().lower() not in ("none", ""):
            try:
                dashed = sum(float(x) for x in str(dash).replace(",", " ").split()) > 0
            except ValueError:
                dashed = True
        names = " ".join(str(e.values.get(k, "")) for k in ("id", "class", "label") if e.values.get(k))
        key = f"{color}|{'dash' if dashed else 'solid'}"
        label = f"{color} {'dashed' if dashed else 'solid'}"

        try:
            path = Path(e)
        except Exception:
            continue
        cur: list = []
        closed = False

        def flush():
            nonlocal cur, closed
            if len(cur) >= 2:
                arr = np.array(cur, dtype=float)
                arr[:, 1] *= -1  # SVG y-down -> y-up
                col.add(arr, closed, key, label, color, dashed, names)
            cur, closed = [], False

        for seg in path:
            if isinstance(seg, Move):
                flush()
                cur = [(seg.end.x, seg.end.y)]
            elif isinstance(seg, Close):
                if cur:
                    cur.append((seg.end.x, seg.end.y))
                    closed = True
                flush()
            else:
                if not cur:
                    cur = [(seg.start.x, seg.start.y)]
                cname = type(seg).__name__
                if cname == "Line":
                    cur.append((seg.end.x, seg.end.y))
                else:
                    try:
                        ln = float(seg.length(error=1e-3))
                    except Exception:
                        ln = 50.0
                    n = int(min(200, max(6, ln / 1.5)))
                    for t in np.linspace(0, 1, n + 1)[1:]:
                        p = seg.point(float(t))
                        cur.append((p.x, p.y))
        flush()

    guess = next((k for k, v in UNIT_MM.items() if abs(v - unit_mm) < 1e-6), "mm")
    return Dieline(id="", name="", source="svg", paths=col.paths, groups=col.groups,
                   unit_mm=unit_mm, unit_guess=guess, warnings=warnings)


# --------------------------------------------------------------------------- PDF
def _pdf_color(c):
    if c is None:
        return None
    c = tuple(c)
    if len(c) == 1:
        v = c[0] * 255
        return _hex(v, v, v)
    if len(c) == 3:
        return _hex(*(x * 255 for x in c))
    if len(c) == 4:
        cc, m, y, k = c
        return _hex(255 * (1 - cc) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k))
    return "#000000"


def _load_pdf(data: bytes) -> Dieline:
    import pymupdf

    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as e:
        raise ImportError_(f"Could not open the PDF: {e}")
    warnings = []
    if doc.page_count > 1:
        warnings.append(f"The PDF has {doc.page_count} pages; only page 1 was imported.")
    page = doc[0]
    col = _Collector()
    for d in page.get_drawings():
        if d.get("type") not in ("s", "fs"):
            continue
        color = _pdf_color(d.get("color")) or "#000000"
        dashes = d.get("dashes") or ""
        dashed = "[" in dashes and not dashes.strip().startswith("[]")
        layer = d.get("layer") or ""
        key = f"{layer}|{color}|{'dash' if dashed else 'solid'}"
        label = (f"{layer} " if layer else "") + f"{color} {'dashed' if dashed else 'solid'}"
        cur: list = []

        def flush(closed=False):
            nonlocal cur
            if len(cur) >= 2:
                arr = np.array(cur, dtype=float)
                arr[:, 1] *= -1
                col.add(arr, closed, key, label, color, dashed, layer)
            cur = []

        for it in d["items"]:
            op = it[0]
            if op == "l":
                p1, p2 = it[1], it[2]
                if cur and math.hypot(cur[-1][0] - p1.x, cur[-1][1] - p1.y) > 1e-4:
                    flush()
                if not cur:
                    cur = [(p1.x, p1.y)]
                cur.append((p2.x, p2.y))
            elif op == "c":
                p1, p2, p3, p4 = [np.array([q.x, q.y]) for q in it[1:5]]
                if cur and math.hypot(cur[-1][0] - p1[0], cur[-1][1] - p1[1]) > 1e-4:
                    flush()
                if not cur:
                    cur = [tuple(p1)]
                n = int(min(64, max(8, np.hypot(*(p4 - p1)) / 2.0 + 6)))
                cur.extend(map(tuple, _bezier(p1, p2, p3, p4, n)[1:]))
            elif op == "re":
                r = it[1]
                flush()
                cur = [(r.x0, r.y0), (r.x1, r.y0), (r.x1, r.y1), (r.x0, r.y1), (r.x0, r.y0)]
                flush(True)
            elif op == "qu":
                q = it[1]
                flush()
                cur = [(q.ul.x, q.ul.y), (q.ur.x, q.ur.y), (q.lr.x, q.lr.y), (q.ll.x, q.ll.y), (q.ul.x, q.ul.y)]
                flush(True)
        flush(bool(d.get("closePath")))
    return Dieline(id="", name="", source="pdf", paths=col.paths, groups=col.groups,
                   unit_mm=UNIT_MM["pt"], unit_guess="pt", warnings=warnings)


# --------------------------------------------------------------------------- DXF
_DASH_WORDS = ("DASH", "HIDDEN", "CENTER", "PHANTOM", "DOT", "FOLD", "CREASE")


def _iter_entities(layout, depth=0):
    for e in layout:
        if e.dxftype() == "INSERT" and depth < 5:
            try:
                yield from _iter_entities(list(e.virtual_entities()), depth + 1)
            except Exception:
                pass
        else:
            yield e


def _load_dxf(data: bytes) -> Dieline:
    import ezdxf
    from ezdxf import colors as ecolors
    from ezdxf import path as epath
    from ezdxf import recover, units

    with tempfile.TemporaryDirectory() as td:
        fp = os.path.join(td, "in.dxf")
        with open(fp, "wb") as f:
            f.write(data)
        try:
            doc = ezdxf.readfile(fp)
        except Exception:
            try:
                doc, _aud = recover.readfile(fp)
            except Exception as e:
                raise ImportError_(f"Could not read the DXF: {e}")

    ins = int(doc.header.get("$INSUNITS", 0) or 0)
    warnings = []
    if ins == 0:
        unit_mm, guess = 1.0, "mm"
        warnings.append("The DXF has no unit information; assumed millimetres.")
    else:
        try:
            unit_mm = float(units.conversion_factor(ins, units.MM))
            guess = next((k for k, v in UNIT_MM.items() if abs(v - unit_mm) < 1e-6), "mm")
        except Exception:
            unit_mm, guess = 1.0, "mm"
    flat = 0.03 / unit_mm  # 0.03 mm chord tolerance

    col = _Collector()
    for e in _iter_entities(doc.modelspace()):
        t = e.dxftype()
        if t in ("TEXT", "MTEXT", "DIMENSION", "POINT", "HATCH", "IMAGE", "LEADER", "MLEADER", "ATTRIB", "ATTDEF"):
            continue
        layer = e.dxf.get("layer", "0")
        try:
            lyr = doc.layers.get(layer)
            if lyr.is_off() or lyr.is_frozen():
                continue
            lyr_color, lyr_lt = lyr.color, lyr.dxf.get("linetype", "CONTINUOUS")
        except Exception:
            lyr_color, lyr_lt = 7, "CONTINUOUS"
        aci = e.dxf.get("color", 256)
        if aci in (0, 256):
            aci = lyr_color
        lt = str(e.dxf.get("linetype", "BYLAYER") or "BYLAYER")
        if lt.upper() == "BYLAYER":
            lt = lyr_lt
        dashed = any(w in lt.upper() for w in _DASH_WORDS)
        try:
            rgb = ecolors.aci2rgb(abs(int(aci))) if 0 < abs(int(aci)) < 256 else (0, 0, 0)
            color = _hex(*tuple(rgb))
        except Exception:
            color = "#000000"
        key = f"layer:{layer}|{'dash' if dashed else 'solid'}"
        label = f"Layer {layer} ({color}{', dashed' if dashed else ''})"
        try:
            p = epath.make_path(e)
        except Exception:
            continue
        for sub in p.sub_paths():
            try:
                pts = [(v.x, v.y) for v in sub.flattening(flat)]
            except Exception:
                continue
            col.add(pts, sub.is_closed, key, label, color, dashed, layer)
    return Dieline(id="", name="", source="dxf", paths=col.paths, groups=col.groups,
                   unit_mm=unit_mm, unit_guess=guess, warnings=warnings)
