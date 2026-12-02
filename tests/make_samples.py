"""Generate sample carton dielines (STE = straight tuck end, RTE = reverse tuck end) as SVG/DXF/PDF."""
import sys, os
import numpy as np

def dieline(kind="ste", L=70, W=45, H=120):
    g = 15
    x0, x1, x2, x3, x4 = g, g + L, g + L + W, g + 2 * L + W, g + 2 * L + 2 * W
    tuck = 15
    flap = W
    bot = flap + tuck
    yb = bot
    yt = yb + H
    d = 28  # dust flap depth
    P = []
    # bottom side
    if kind == "ste":
        bottom_on_p1 = True
    else:
        bottom_on_p1 = False
    P += [(x0, yb)]
    if bottom_on_p1:
        P += [(x0, tuck), (x0 + 5, 0), (x1 - 5, 0), (x1, tuck), (x1, yb)]
    else:
        P += [(x1, yb)]
    P += [(x1 + 4, yb - d), (x2 - 4, yb - d), (x2, yb)]
    if bottom_on_p1:
        P += [(x3, yb)]
    else:
        P += [(x2, tuck), (x2 + 5, 0), (x3 - 5, 0), (x3, tuck), (x3, yb)]
    P += [(x3 + 4, yb - d), (x4 - 4, yb - d), (x4, yb)]
    # right side + top (right to left)
    P += [(x4, yt), (x4 - 4, yt + d), (x3 + 4, yt + d), (x3, yt), (x2, yt),
          (x2 - 4, yt + d), (x1 + 4, yt + d), (x1, yt),
          (x1, yt + flap), (x1 - 5, yt + flap + tuck), (x0 + 5, yt + flap + tuck), (x0, yt + flap), (x0, yt)]
    # glue flap
    P += [(x0, yt - 5), (3, yt - 14), (3, yb + 14), (x0, yb + 5)]
    outline = np.array(P, float)
    creases = []
    for x in (x1, x2, x3):
        creases.append([(x, yb), (x, yt)])
    creases.append([(x0, yb + 5), (x0, yt - 5)])
    creases += [[(x0, yb), (x2, yb)], [(x3, yb), (x4, yb)], [(x0, yt), (x2, yt)], [(x3, yt), (x4, yt)]]
    creases += [[(x0 + 0, yt + flap), (x1, yt + flap)]]
    if bottom_on_p1:
        creases += [[(x0, tuck), (x1, tuck)]]
    else:
        creases += [[(x2, tuck), (x3, tuck)], [(x2, yb), (x3, yb)]]
    if not bottom_on_p1:
        pass
    creases += [[(x1, yt), (x1 + 0.0, yt)]][:0]
    return outline, creases

def write_svg(path, outline, creases, mm=True):
    w = outline[:, 0].max() + 10; h = outline[:, 1].max() + 10
    pts = " ".join(f"{x+5:.3f},{h-(y+5):.3f}" for x, y in outline)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{h}mm" viewBox="0 0 {w} {h}">']
    s.append(f'<g id="cut"><polygon points="{pts}" fill="none" stroke="#ff0000" stroke-width="0.25"/></g>')
    s.append('<g id="crease" stroke="#0000ff" stroke-width="0.25" stroke-dasharray="2,1">')
    for a, b in creases:
        s.append(f'<line x1="{a[0]+5:.3f}" y1="{h-(a[1]+5):.3f}" x2="{b[0]+5:.3f}" y2="{h-(b[1]+5):.3f}"/>')
    s.append('</g></svg>')
    open(path, "w").write("\n".join(s))

def write_dxf(path, outline, creases):
    import ezdxf
    doc = ezdxf.new("R2010", setup=True)
    doc.units = 4
    doc.layers.add("CUT", color=1)
    doc.layers.add("CREASE", color=5, linetype="DASHED")
    msp = doc.modelspace()
    msp.add_lwpolyline([tuple(p) for p in outline], close=True, dxfattribs={"layer": "CUT"})
    for a, b in creases:
        msp.add_line(a, b, dxfattribs={"layer": "CREASE"})
    doc.saveas(path)

def write_pdf(path, outline, creases):
    from reportlab.pdfgen import canvas
    mm = 72 / 25.4
    w = outline[:, 0].max() + 10; h = outline[:, 1].max() + 10
    c = canvas.Canvas(path, pagesize=(w * mm, h * mm))
    c.setStrokeColorRGB(0, 0, 0); c.setLineWidth(0.5)
    p = c.beginPath()
    p.moveTo((outline[0, 0] + 5) * mm, (outline[0, 1] + 5) * mm)
    for x, y in outline[1:]:
        p.lineTo((x + 5) * mm, (y + 5) * mm)
    p.close(); c.drawPath(p, stroke=1, fill=0)
    c.setStrokeColorRGB(1, 0, 1); c.setDash(3, 2)
    for a, b in creases:
        c.line((a[0] + 5) * mm, (a[1] + 5) * mm, (b[0] + 5) * mm, (b[1] + 5) * mm)
    c.save()

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "tests/samples"
    os.makedirs(out, exist_ok=True)
    for kind in ("ste", "rte"):
        o, c = dieline(kind)
        write_svg(f"{out}/{kind}.svg", o, c)
        write_dxf(f"{out}/{kind}.dxf", o, c)
        write_pdf(f"{out}/{kind}.pdf", o, c)
    print("ok", os.listdir(out))
