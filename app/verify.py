"""Printability verification of a nesting layout.

An independent re-check of the result with exact geometry (it does not trust the nesting engine), plus the data an estimator
needs to quote the job elsewhere: ups, sheets to buy (with spoilage and make-ready), rule lengths for the die, board area and cost.
Everything is computed from the stored Layout; nothing here changes the layout.
"""
from __future__ import annotations

import dataclasses
import datetime
import io
import math
import time

from shapely import affinity
from shapely.geometry import Polygon, box as sbox
from shapely.ops import unary_union
from shapely.strtree import STRtree

from .nesting import allowed_angles, NestOptions, Part, nest, rot_geom, rot_pts

TOL = 0.02  # mm


def _place(g, p):
    return affinity.translate(rot_geom(g, p.rot), p.tx, p.ty)


def _plen(pts, closed):
    n = len(pts)
    s = sum(math.dist(pts[i], pts[i + 1]) for i in range(n - 1))
    return s + (math.dist(pts[-1], pts[0]) if closed and n > 2 else 0.0)


def _bleed_geom(ld):
    rings = [Polygon(pts).buffer(0) for pts, closed, role in ld.paths if role == "bleed" and closed and len(pts) >= 3]
    rings = [r for r in rings if not r.is_empty and r.area > 1]
    return unary_union(rings) if rings else None


def _chk(cid, status, title, detail, value=None, limit=None, es=None):
    """es = (title_es, detail_es); the client picks the language."""
    return {"id": cid, "status": status, "title": title, "detail": detail, "title_es": (es or (title, detail))[0], "detail_es": (es or (title, detail))[1], "value": value, "limit": limit}


def build_report(L, cfg: dict | None = None) -> dict:
    cfg = cfg or {}
    s, o = L.spec, L.opts
    press = cfg.get("press") or {}
    run = cfg.get("run") or {}
    ux0, uy0, ux1, uy1 = s.usable()
    usable = sbox(ux0, uy0, ux1, uy1)
    n = len(L.placements)
    cut = [_place(L.designs[p.design].cut_sil, p) for p in L.placements]
    pack = [_place(L.designs[p.design].sil, p) for p in L.placements]
    checks = []

    # 1 ---- count integrity
    counts = [0] * len(L.designs)
    bad_idx = 0
    for p in L.placements:
        if 0 <= p.design < len(counts):
            counts[p.design] += 1
        else:
            bad_idx += 1
    reported = (L.stats or {}).get("cartons_per_sheet", n)
    if bad_idx or reported != n or sum(counts) != n:
        checks.append(_chk("count", "fail", "Count", f"The layout holds {n} placements but the summary says {reported}.", n, reported, es=("Conteo", f"El acomodo tiene {n} cartones pero el resumen dice {reported}.")))
    else:
        _cs = ", ".join(f"{L.letter_of(i)}={c}" for i, c in enumerate(counts))
        checks.append(_chk("count", "ok", "Count", f"Every placed carton is counted once: {_cs} (total {n}).", n, es=("Conteo", f"Cada cartón colocado se cuenta una sola vez: {_cs} (total {n}).")))

    # 2 ---- inside the printable area
    worst, worst_k = float("inf"), None
    for k, g in enumerate(cut):
        b = g.bounds
        m = min(b[0] - ux0, b[1] - uy0, ux1 - b[2], uy1 - b[3])
        if m < worst:
            worst, worst_k = m, k
    if n == 0:
        checks.append(_chk("inside", "fail", "Inside the printable area", "Nothing was placed.", es=("Dentro del área imprimible", "No se colocó ningún cartón.")))
    elif worst < -TOL:
        checks.append(_chk("inside", "fail", "Inside the printable area", f"Carton {worst_k + 1} sticks out of the usable area by {-worst:.2f} mm.", round(worst, 2), 0, es=("Dentro del área imprimible", f"El cartón {worst_k + 1} sobresale {-worst:.2f} mm del área útil.")))
    else:
        checks.append(_chk("inside", "ok", "Inside the printable area", f"All cut outlines are inside the usable area (gripper, tail, margins and colour bar excluded). Closest to an edge: {worst:.2f} mm.", round(worst, 2), 0,
                           es=("Dentro del área imprimible", f"Todos los contornos de corte están dentro del área útil (sin pinza, cola, márgenes ni barra de color). El más cercano a un borde: {worst:.2f} mm.")))

    # 3 ---- overlaps (exact)
    ov = []
    if n > 1:
        tree = STRtree(pack)
        for i, g in enumerate(pack):
            for j in tree.query(g):
                j = int(j)
                if j > i and g.intersection(pack[j]).area > 1e-3:
                    ov.append((i + 1, j + 1))
    checks.append(_chk("overlap", "fail", "No overlaps", f"{len(ov)} pair(s) overlap, e.g. cartons {ov[0][0]} and {ov[0][1]}.", len(ov), 0, es=("Sin traslapes", f"{len(ov)} par(es) de cartones se traslapan, p. ej. {ov[0][0]} y {ov[0][1]}.")) if ov
                  else _chk("overlap", "ok", "No overlaps", "No two cartons share any area (exact polygon test).", 0, 0, es=("Sin traslapes", "Ningún par de cartones comparte área (prueba exacta de polígonos).")))

    # 4 ---- spacing between cartons
    def min_dist(polys):
        if len(polys) < 2:
            return None
        t = STRtree(polys)
        best = float("inf")
        reach = max(o.gap, 0) + 5.0
        for i, g in enumerate(polys):
            for j in t.query(g.buffer(reach)):
                j = int(j)
                if j > i:
                    best = min(best, g.distance(polys[j]))
        return None if best == float("inf") else best

    dpack, dcut = min_dist(pack), min_dist(cut)
    die_min = float(press.get("min_die_gap") or 0)
    if dpack is None:
        checks.append(_chk("spacing", "skip", "Spacing between cartons", "Only one carton on the sheet.", es=("Separación entre cartones", "Solo hay un cartón en el pliego.")))
    else:
        need = max(o.gap, die_min)
        if dpack < need - TOL:
            checks.append(_chk("spacing", "fail", "Spacing between cartons", f"Closest cartons are {dpack:.2f} mm apart; required {need:g} mm" + (f" (die maker minimum {die_min:g} mm)." if die_min > o.gap else "."), round(dpack, 2), need,
                               es=("Separación entre cartones", f"Los cartones más cercanos están a {dpack:.2f} mm; se requieren {need:g} mm" + (f" (mínimo del troquelador {die_min:g} mm)." if die_min > o.gap else "."))))
        else:
            dd = dcut is not None and abs(dcut - dpack) > 0.01
            extra, extra_es = (f" Cut line to cut line: {dcut:.2f} mm.", f" De línea de corte a línea de corte: {dcut:.2f} mm.") if dd else ("", "")
            checks.append(_chk("spacing", "ok", "Spacing between cartons", f"Closest cartons are {dpack:.2f} mm apart (required {need:g} mm).{extra}", round(dpack, 2), need,
                               es=("Separación entre cartones", f"Los cartones más cercanos están a {dpack:.2f} mm (se requieren {need:g} mm).{extra_es}")))

    # 5 ---- printed area (bleed) inside the printable area and clear of neighbours
    bleeds = [_bleed_geom(d) for d in L.designs]
    if all(b is None for b in bleeds):
        checks.append(_chk("bleed", "warn", "Bleed / printed area", "The files carry no bleed lines, so the printed area could not be checked against the gripper and margins. Spacing was measured from the cut line.",
                           es=("Sangrado / área impresa", "Los archivos no traen líneas de sangrado, así que no se pudo comprobar el área impresa contra la pinza y los márgenes. La separación se midió desde la línea de corte.")))
    else:
        over, wi = 0.0, None
        pb = []
        for k, p in enumerate(L.placements):
            b = bleeds[p.design]
            g = _place(b if b is not None else L.designs[p.design].cut_sil, p)
            pb.append(g)
            bb = g.bounds
            ex = max(ux0 - bb[0], uy0 - bb[1], bb[2] - ux1, bb[3] - uy1)
            if ex > over:
                over, wi = ex, k
        into = []
        if n > 1:
            t2 = STRtree(pb)
            for i, g in enumerate(pb):
                for j in t2.query(g):
                    j = int(j)
                    if j != i and g.intersection(cut[j]).area > 1e-3:
                        into.append((i + 1, j + 1))
        msgs, msgs_es, st = [], [], "ok"
        if over > TOL:
            st = "fail"; msgs.append(f"The bleed of carton {wi + 1} goes {over:.2f} mm beyond the printable area (it would print on the gripper / margin).")
            msgs_es.append(f"El sangrado del cartón {wi + 1} excede {over:.2f} mm el área imprimible (se imprimiría sobre la pinza o el margen).")
        if into:
            st = "fail"; msgs.append(f"The bleed of carton {into[0][0]} reaches into carton {into[0][1]} ({len(into)} case(s)): artwork would print over a neighbouring box.")
            msgs_es.append(f"El sangrado del cartón {into[0][0]} invade el cartón {into[0][1]} ({len(into)} caso(s)): el arte se imprimiría sobre la caja vecina.")
        if any(b is None for b in bleeds) and st == "ok":
            st = "warn"; msgs.append("Some designs have no bleed lines; they were checked on the cut line only.")
            msgs_es.append("Algunos diseños no tienen líneas de sangrado; se revisaron solo sobre la línea de corte.")
        checks.append(_chk("bleed", st, "Bleed / printed area", " ".join(msgs) or "Every bleed outline stays inside the printable area and does not touch a neighbouring carton.", round(over, 2) if over > 0 else 0, 0,
                           es=("Sangrado / área impresa", " ".join(msgs_es) or "Todos los contornos de sangrado quedan dentro del área imprimible y no tocan a un cartón vecino.")))

    # 6 ---- grain direction (per design: the rule drawn on the dieline, the sheet fibre and the rotation policy chosen)
    def _grain_ok(cg, rot):
        same = (o.sheet_grain == "w" and cg == "x") or (o.sheet_grain == "h" and cg == "y")
        r = rot % 180
        return (min(r, 180 - r) < 0.05) if same else (abs(r - 90) < 0.05)
    against = {}      # design index -> [carton numbers rotated against the grain]
    for k, p in enumerate(L.placements):
        dd = L.designs[p.design]
        if o.sheet_grain == "any" or dd.carton_grain == "any":
            continue
        if not _grain_ok(dd.carton_grain, p.rot):
            against.setdefault(p.design, []).append(k + 1)
    undefined = [d.name for d in L.designs if d.carton_grain == "any" and d.rot_mode != "fixed"]
    hard = sum(len(v) for i, v in against.items() if L.designs[i].rot_mode != "free")      # against the grain without the engineer allowing it
    soft = sum(len(v) for i, v in against.items() if L.designs[i].rot_mode == "free")      # rotated freely on purpose
    if o.sheet_grain == "any":
        checks.append(_chk("grain", "skip", "Grain direction", "The sheet grain was set to 'not important', so no grain rule was applied.", es=("Dirección de fibra", "La fibra del pliego está en «no importa», no se aplicó regla de fibra.")))
    elif hard:
        ex_ = next(v[0] for i, v in against.items() if L.designs[i].rot_mode != "free")
        checks.append(_chk("grain", "fail", "Grain direction", f"{hard} carton(s) end up against the grain (rotation policy 'as drawn' or 'flip' conflicts with the grain), e.g. carton {ex_}.", hard, 0,
                           es=("Dirección de fibra", f"{hard} cartón(es) quedan contra la fibra (la política de rotación «fija» o «0°/180°» contradice la fibra), p. ej. el {ex_}.")))
    elif soft or undefined:
        msgs, msgs_es = [], []
        if soft:
            names = ", ".join(L.designs[i].name for i in against if L.designs[i].rot_mode == "free")
            msgs.append(f"{soft} carton(s) of {names} are rotated against the grain because free rotation was chosen on purpose. Confirm this does not hurt the folding performance.")
            msgs_es.append(f"{soft} cartón(es) de {names} están girados contra la fibra porque se eligió rotación libre. Confirma que no afecta el comportamiento de la caja al doblarse.")
        if undefined:
            msgs.append("No grain direction was set on the drawing for: " + ", ".join(undefined) + " — their rotation is not tied to the fibre.")
            msgs_es.append("No se indicó la dirección de fibra sobre el dibujo de: " + ", ".join(undefined) + " — su rotación no está ligada a la fibra.")
        checks.append(_chk("grain", "warn", "Grain direction", " ".join(msgs), soft + len(undefined), 0, es=("Dirección de fibra", " ".join(msgs_es))))
    else:
        checks.append(_chk("grain", "ok", "Grain direction", "Every carton keeps its grain along the sheet fibre direction.", 0, 0, es=("Dirección de fibra", "Todos los cartones conservan la fibra en la dirección de la fibra del pliego.")))

    # 6b ---- rotation policy chosen per design must be respected by every placement
    badpol = []
    for k, p in enumerate(L.placements):
        dd = L.designs[p.design]
        okang = [a % 360 for a in allowed_angles(o.sheet_grain, dd.carton_grain, o.rot_step, dd.rot_mode)]
        if not any(abs(((p.rot % 360) - a + 180) % 360 - 180) < 0.05 for a in okang):
            badpol.append(k + 1)
    pol_txt = {"grain": ("obey grain", "obedecer fibra"), "flip": ("0° / 180° only", "solo 0° / 180°"), "fixed": ("as drawn (no rotation)", "como está dibujada (sin rotar)"), "free": ("free rotation", "rotación libre")}
    pol = "; ".join(f"{d.name}: {pol_txt[d.rot_mode][0]}" for d in L.designs); pol_es = "; ".join(f"{d.name}: {pol_txt[d.rot_mode][1]}" for d in L.designs)
    checks.append(_chk("rotpolicy", "fail", "Rotation policy", f"{len(badpol)} carton(s) break the rotation policy ({pol}), e.g. carton {badpol[0]}.", len(badpol), 0, es=("Política de rotación", f"{len(badpol)} cartón(es) no cumplen la política de rotación ({pol_es}), p. ej. el {badpol[0]}.")) if badpol
                  else _chk("rotpolicy", "ok", "Rotation policy", f"Every carton follows its rotation policy ({pol}).", 0, 0, es=("Política de rotación", f"Todos los cartones cumplen su política de rotación ({pol_es}).")))

    # 7 ---- rotations a die maker has to be told about
    odd = sorted({round(p.rot % 360, 1) for p in L.placements if abs((p.rot % 90)) > 0.05 and abs((p.rot % 90) - 90) > 0.05})
    _oa = ", ".join(f"{a:g}°" for a in odd)
    checks.append(_chk("rotation", "warn", "Rotations", f"Cartons are placed at non-square angles ({_oa}). The die must be made at those angles; confirm that the die maker and the press feeding accept it.", len(odd),
                       es=("Rotaciones", f"Hay cartones en ángulos no ortogonales ({_oa}). El troquel debe hacerse con esos ángulos; confirma con el troquelador y con la alimentación de la prensa.")) if odd
                  else _chk("rotation", "ok", "Rotations", "All cartons are square to the sheet (0° / 90° / 180° / 270°).", 0, es=("Rotaciones", "Todos los cartones están a escuadra con el pliego (0° / 90° / 180° / 270°).")))

    # 8 ---- press limits (only the ones that were filled in)
    pl = []   # (english, spanish)
    sw, sh = s.width, s.height
    def lim(key, val, below, en, es_):
        m = float(press.get(key) or 0)
        if m and ((val < m - TOL) if below else (val > m + TOL)):
            pl.append((en.format(v=val, m=m), es_.format(v=val, m=m)))
    lim("min_w", sw, True, "sheet width {v:g} mm is below the press minimum {m:g} mm", "el ancho de pliego {v:g} mm es menor al mínimo de la prensa {m:g} mm")
    lim("min_h", sh, True, "sheet length {v:g} mm is below the press minimum {m:g} mm", "el largo de pliego {v:g} mm es menor al mínimo de la prensa {m:g} mm")
    lim("max_w", sw, False, "sheet width {v:g} mm is above the press maximum {m:g} mm", "el ancho de pliego {v:g} mm excede el máximo de la prensa {m:g} mm")
    lim("max_h", sh, False, "sheet length {v:g} mm is above the press maximum {m:g} mm", "el largo de pliego {v:g} mm excede el máximo de la prensa {m:g} mm")
    lim("min_gripper", s.gripper, True, "gripper {v:g} mm is below the press minimum {m:g} mm", "la pinza {v:g} mm es menor al mínimo de la prensa {m:g} mm")
    lim("min_side", min(s.left, s.right), True, "side margin {v:g} mm is below {m:g} mm", "el margen lateral {v:g} mm es menor a {m:g} mm")
    lim("max_img_w", ux1 - ux0, False, "printable width {v:g} mm exceeds the maximum image width {m:g} mm", "el ancho imprimible {v:g} mm excede el ancho máximo de imagen {m:g} mm")
    lim("max_img_h", uy1 - uy0, False, "printable length {v:g} mm exceeds the maximum image length {m:g} mm", "el largo imprimible {v:g} mm excede el largo máximo de imagen {m:g} mm")
    if not any(press.get(k) for k in ("min_w", "min_h", "max_w", "max_h", "min_gripper", "min_side", "max_img_w", "max_img_h")):
        checks.append(_chk("press", "skip", "Press limits", "No press limits were entered. Fill in the press profile to check sheet size, gripper and image area.",
                           es=("Límites de la prensa", "No se capturaron límites de la prensa. Llena el perfil de prensa para revisar tamaño de pliego, pinza y área de imagen.")))
    else:
        checks.append(_chk("press", "fail", "Press limits", "; ".join(x[0] for x in pl).capitalize() + ".", len(pl), 0, es=("Límites de la prensa", "; ".join(x[1] for x in pl).capitalize() + ".")) if pl
                      else _chk("press", "ok", "Press limits", "Sheet size, gripper, side margins and image area are within the press profile.", 0, 0,
                                es=("Límites de la prensa", "El tamaño de pliego, la pinza, los márgenes laterales y el área de imagen están dentro del perfil de la prensa.")))

    # ---- die / rules data
    rules = {"cut": 0.0, "crease": 0.0, "perf": 0.0}
    per_design = []
    for i, d in enumerate(L.designs):
        lens = {"cut": 0.0, "crease": 0.0, "perf": 0.0}
        for pts, closed, role in d.paths:
            if role in lens:
                lens[role] += _plen(pts, closed)
        for r in rules:
            rules[r] += lens[r] * counts[i]
        b = d.cut_sil.bounds
        per_design.append({"letter": L.letter_of(i), "name": d.name, "ups": counts[i], "bbox_mm": [round(b[2] - b[0], 2), round(b[3] - b[1], 2)],
                           "net_area_mm2": round(d.cut_sil.area, 1), "cut_mm": round(lens["cut"], 1), "crease_mm": round(lens["crease"], 1), "perf_mm": round(lens["perf"], 1)})
    ext = None
    if n:
        u = unary_union(cut).bounds
        ext = [round(u[0], 2), round(u[1], 2), round(u[2], 2), round(u[3], 2)]

    # ---- run planning
    qty = run.get("quantities")
    if not isinstance(qty, list) or len(qty) != len(L.designs):
        qty = [d.quantity for d in L.designs]
    qty = [max(0, int(q or 0)) for q in qty]
    spoil = max(0.0, float(run.get("spoilage_pct") or 0))
    setup = max(0, int(run.get("setup_sheets") or 0))
    plan = {"quantities": qty, "spoilage_pct": spoil, "setup_sheets": setup}
    asked = [i for i, q in enumerate(qty) if q > 0]
    if asked and all(counts[i] > 0 for i in asked):
        need = [math.ceil(qty[i] / counts[i]) for i in asked]
        base = max(need)
        run_sheets = math.ceil(base * (1 + spoil / 100.0)) + setup
        sheet_area_m2 = s.width * s.height / 1e6
        plan.update({"sheets_good": base, "sheets_to_buy": run_sheets, "per_design": [
            {"letter": L.letter_of(i), "quantity": qty[i], "ups": counts[i], "sheets_alone": math.ceil(qty[i] / counts[i]), "produced": base * counts[i], "overs": base * counts[i] - qty[i]} for i in asked],
            "boxes_per_sheet_total": n, "sheet_area_m2": round(sheet_area_m2, 4), "board_m2": round(run_sheets * sheet_area_m2, 3)})
        if L.price_per_m2:
            sc = L.price_per_m2 * sheet_area_m2
            plan.update({"sheet_cost": round(sc, 4), "board_cost": round(sc * run_sheets, 2), "board_cost_per_1000": round(sc * run_sheets / max(1, sum(qty)) * 1000, 2)})
        if len(asked) > 1 and max(need) > 1.5 * min(need):
            _mx = ", ".join(f"{L.letter_of(i)}: {math.ceil(qty[i] / counts[i])}" for i in asked)
            checks.append(_chk("mix", "warn", "Design mix", f"The quantities need very different sheet counts per design ({_mx}); the smaller runs will be overproduced. Consider a different mix of ups.",
                               es=("Mezcla de diseños", f"Las cantidades requieren cantidades de pliegos muy distintas por diseño ({_mx}); los tirajes menores quedarán sobreproducidos. Considera otra mezcla de cartones por pliego.")))
    elif asked:
        checks.append(_chk("qty", "fail", "Quantities", "A design with a requested quantity has no carton on the sheet.", None, es=("Cantidades", "Un diseño con cantidad solicitada no tiene ningún cartón en el pliego.")))
        plan["error"] = "a requested design has 0 ups"

    # ---- upper bound and efficiency
    ua = usable.area
    net = sum(d.cut_sil.area * c for d, c in zip(L.designs, counts))
    bound = None
    if len(L.designs) == 1 and L.designs[0].cut_sil.area > 0:
        bound = int(ua // L.designs[0].cut_sil.area)
    eff = {"usable_area_mm2": round(ua, 1), "net_area_mm2": round(net, 1), "usable_utilisation_pct": round(100 * net / ua, 2) if ua else 0,
           "sheet_utilisation_pct": round(100 * net / (s.width * s.height), 2), "area_bound_ups": bound,
           "pct_of_bound": round(100 * n / bound, 1) if bound else None}

    fails = [c for c in checks if c["status"] == "fail"]
    warns = [c for c in checks if c["status"] == "warn"]
    verdict = "fail" if fails else "warn" if warns else "ok"
    return {
        "verdict": verdict, "checks": checks, "ups": n, "per_design": per_design,
        "sheet": {"w": s.width, "h": s.height, "usable": [round(ux0, 2), round(uy0, 2), round(ux1, 2), round(uy1, 2)], "gripper": s.gripper, "tail": s.tail, "left": s.left, "right": s.right,
                  "bar": s.bar, "bar_edge": s.bar_edge, "area_m2": round(s.width * s.height / 1e6, 4)},
        "settings": {"gap_mm": o.gap, "sheet_grain": o.sheet_grain, "rot_step": o.rot_step, "mode": o.mode, "effort": o.effort, "method_used": L.method},
        "die": {"cut_m": round(rules["cut"] / 1000, 3), "crease_m": round(rules["crease"] / 1000, 3), "perf_m": round(rules["perf"] / 1000, 3), "extent": ext,
                "extent_mm": [round(ext[2] - ext[0], 1), round(ext[3] - ext[1], 1)] if ext else None},
        "plan": plan, "efficiency": eff, "generated": datetime.datetime.now().isoformat(timespec="seconds"),
    }


def probe(L, budget_s: float = 60.0) -> dict:
    """Re-nest the same job with other search settings (same gap, grain and rotation rules) to see whether a better count exists."""
    base = len(L.placements)
    parts = [Part(sil=d.sil, name=d.name, carton_grain=d.carton_grain, quantity=d.quantity, max_up=d.max_up, net_area=d.cut_sil.area, rot_mode=d.rot_mode) for d in L.designs]
    t0 = time.time()
    rows = []
    variants = [("rect", "thorough"), ("shape", "thorough"), ("auto", "thorough")]
    for mode, eff in variants:
        if time.time() - t0 > budget_s:
            break
        if mode == L.opts.mode and eff == L.opts.effort:
            continue
        opts = dataclasses.replace(L.opts, mode=mode, effort=eff)
        try:
            res = nest(parts, L.spec, opts)
            rows.append({"mode": mode, "effort": eff, "ups": len(res.placements), "method": res.method, "seconds": round(res.seconds, 1)})
        except Exception as e:  # noqa: BLE001
            rows.append({"mode": mode, "effort": eff, "ups": None, "error": str(e)[:120]})
    # sensitivity (information only: these change the rules)
    sens = []
    for dg in (-1.0, 1.0):
        g = round(L.opts.gap + dg, 2)
        if g < 0 or time.time() - t0 > budget_s:
            continue
        try:
            res = nest(parts, L.spec, dataclasses.replace(L.opts, gap=g))
            sens.append({"gap": g, "ups": len(res.placements)})
        except Exception:  # noqa: BLE001
            pass
    best = max([base] + [r["ups"] for r in rows if r.get("ups") is not None])
    return {"current": base, "best": best, "better": best > base, "variants": rows, "sensitivity": sens, "seconds": round(time.time() - t0, 1)}


# --------------------------------------------------------------------------- PDF report
def report_pdf(L, rep: dict, job: dict) -> bytes:
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    es = job.get("lang") == "es"
    T = lambda en, es_: es_ if es else en
    PW, PH = 297.0, 210.0
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(PW * mm, PH * mm))
    c.setTitle(T("Nesting verification - ", "Verificación de nesting - ") + (job.get("name") or L.name))
    s = L.spec
    col = {"ok": (0.1, 0.5, 0.25), "warn": (0.75, 0.45, 0.0), "fail": (0.75, 0.1, 0.1), "skip": (0.45, 0.45, 0.45)}
    word = {"ok": T("PASS", "CUMPLE"), "warn": T("CHECK", "REVISAR"), "fail": T("FAIL", "NO CUMPLE"), "skip": "N/A"}

    def txt(x, y, t, size=8, bold=False, rgb=(0.1, 0.1, 0.1), right=False):
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        c.setFillColorRGB(*rgb)
        (c.drawRightString if right else c.drawString)(x * mm, y * mm, str(t))

    def header(title):
        txt(10, PH - 12, title, 15, True)
        v = rep["verdict"]
        txt(PW - 10, PH - 12, {"ok": T("VERDICT: PRINTABLE", "VEREDICTO: IMPRIMIBLE"), "warn": T("VERDICT: REVIEW", "VEREDICTO: REVISAR"), "fail": T("VERDICT: NOT PRINTABLE", "VEREDICTO: NO IMPRIMIBLE")}[v], 11, True, col[v], True)
        sub = "   |   ".join(x for x in (job.get("name"), job.get("client"), job.get("ref"), job.get("engineer"), rep["generated"][:16].replace("T", " ")) if x)
        txt(10, PH - 18, sub, 8, False, (0.35, 0.35, 0.35))
        c.setStrokeColorRGB(0.8, 0.8, 0.8); c.line(10 * mm, (PH - 20) * mm, (PW - 10) * mm, (PH - 20) * mm)

    # page 1: drawing + key figures
    header(T("Nesting verification report", "Reporte de verificación de nesting"))
    ax, ay, aw, ah = 10.0, 14.0, 170.0, PH - 40.0
    sc = min(aw / s.width, ah / s.height)
    ox, oy = ax + (aw - s.width * sc) / 2, ay + (ah - s.height * sc) / 2
    X = lambda x: (ox + x * sc) * mm
    Y = lambda y: (oy + y * sc) * mm
    c.setFillColorRGB(0.95, 0.95, 0.95); c.rect(X(0), Y(0), s.width * sc * mm, s.height * sc * mm, stroke=0, fill=1)
    ux0, uy0, ux1, uy1 = s.usable()
    c.setFillColorRGB(1, 1, 1); c.rect(X(ux0), Y(uy0), (ux1 - ux0) * sc * mm, (uy1 - uy0) * sc * mm, stroke=0, fill=1)
    c.setStrokeColorRGB(0.5, 0.5, 0.5); c.setLineWidth(0.5); c.rect(X(0), Y(0), s.width * sc * mm, s.height * sc * mm, stroke=1, fill=0)
    pal = {"cut": (0.9, 0, 0), "crease": (0, 0.34, 1), "perf": (0, 0.6, 0.6), "bleed": (0.18, 0.62, 0.27), "groove": (0.58, 0.2, 0.92)}
    for p in L.placements:
        for pts, closed, role in L.designs[p.design].paths:
            if role not in pal or len(pts) < 2:
                continue
            q = rot_pts(pts, p.rot) + [p.tx, p.ty]
            c.setStrokeColorRGB(*pal[role]); c.setLineWidth(0.35 if role == "cut" else 0.25)
            c.setDash(*(() if role == "cut" else (1.2, 0.8))) if False else c.setDash(*((1.2, 0.8),)) if role != "cut" else c.setDash()
            pth = c.beginPath(); pth.moveTo(X(q[0][0]), Y(q[0][1]))
            for x, y in q[1:]:
                pth.lineTo(X(x), Y(y))
            if closed:
                pth.close()
            c.drawPath(pth, stroke=1, fill=0)
    c.setDash()
    c.setStrokeColorRGB(0.2, 0.2, 0.2); c.setFillColorRGB(0.2, 0.2, 0.2); c.setLineWidth(0.3)
    yy = Y(0) - 4 * mm; c.line(X(0), yy, X(s.width), yy); txt(ox + s.width * sc / 2 - 8, oy - 8, f"{s.width:g} mm", 8)
    xx = X(s.width) + 4 * mm; c.line(xx, Y(0), xx, Y(s.height)); c.saveState(); c.translate(xx + 3 * mm, Y(s.height / 2)); c.rotate(90); c.setFont("Helvetica", 8); c.drawString(-8 * mm, 0, f"{s.height:g} mm"); c.restoreState()
    kx = 192
    kp = [(T("Cartons per sheet (ups)", "Cartones por pliego"), rep["ups"]), (T("Sheet", "Pliego"), f"{s.width:g} × {s.height:g} mm"), (T("Usable area", "Área útil"), f"{ux1 - ux0:g} × {uy1 - uy0:g} mm"),
          (T("Utilisation (sheet)", "Aprovechamiento (pliego)"), f'{rep["efficiency"]["sheet_utilisation_pct"]} %'), (T("Utilisation (usable)", "Aprovechamiento (útil)"), f'{rep["efficiency"]["usable_utilisation_pct"]} %'),
          (T("Spacing required", "Separación requerida"), f'{rep["settings"]["gap_mm"]:g} mm'), (T("Method", "Método"), rep["settings"]["method_used"]),
          (T("Cut rule per sheet", "Regla de corte por pliego"), f'{rep["die"]["cut_m"]} m'), (T("Crease rule per sheet", "Regla de hendido por pliego"), f'{rep["die"]["crease_m"]} m')]
    if rep["efficiency"].get("area_bound_ups"):
        kp.insert(3, (T("Area upper bound", "Cota superior por área"), f'{rep["efficiency"]["area_bound_ups"]} ups ({rep["efficiency"]["pct_of_bound"]} %)'))
    if rep["plan"].get("sheets_to_buy"):
        kp += [(T("Sheets to run (good)", "Pliegos a imprimir (buenos)"), rep["plan"]["sheets_good"]), (T("Sheets to buy", "Pliegos a comprar"), rep["plan"]["sheets_to_buy"])]
    y = PH - 30
    txt(kx, y, T("Key figures", "Cifras clave"), 10, True); y -= 6
    for k, v in kp:
        txt(kx, y, k, 8, False, (0.4, 0.4, 0.4)); txt(PW - 10, y, v, 8, True, right=True); y -= 5.2
    txt(10, 6, T("Independent geometric re-check of the stored layout. Confirm die and press constraints with the die maker and the press operator.", "Revisión geométrica independiente del acomodo guardado. Confirma las restricciones de troquel y prensa con el troquelador y el operador."), 6.5, False, (0.45, 0.45, 0.45))
    c.showPage()

    # page 2: checks + quote data
    header(T("Checks and quote data", "Verificaciones y datos para cotizar"))
    y = PH - 30
    txt(10, y, T("Checks", "Verificaciones"), 10, True); y -= 6
    for ck in rep["checks"]:
        txt(10, y, word[ck["status"]], 8, True, col[ck["status"]]); txt(26, y, ck["title_es"] if es else ck["title"], 8, True)
        words, line, lines = (ck["detail_es"] if es else ck["detail"]).split(), "", []
        for w in words:
            if len(line) + len(w) > 112:
                lines.append(line); line = w
            else:
                line = (line + " " + w).strip()
        lines.append(line)
        for ln in lines:
            txt(70, y, ln, 7.5); y -= 4.2
        y -= 1.5
        if y < 70:
            break
    y -= 2
    txt(10, y, T("Quote data", "Datos para cotizar"), 10, True); y -= 6
    pl = rep["plan"]; die = rep["die"]
    rows = [(T("Sheet size", "Tamaño de pliego"), f'{s.width:g} × {s.height:g} mm  ({rep["sheet"]["area_m2"]} m2)'), (T("Ups per sheet", "Cartones por pliego"), ", ".join(f'{d["letter"]}={d["ups"]}' for d in rep["per_design"])),
            (T("Die extent", "Extensión del troquel"), f'{die["extent_mm"][0]} × {die["extent_mm"][1]} mm' if die["extent_mm"] else "—"), (T("Cut / crease / perf (m per sheet)", "Corte / hendido / perforado (m por pliego)"), f'{die["cut_m"]} / {die["crease_m"]} / {die["perf_m"]}')]
    if pl.get("sheets_to_buy"):
        rows += [(T("Good sheets / sheets to buy", "Pliegos buenos / a comprar"), f'{pl["sheets_good"]} / {pl["sheets_to_buy"]}  ({T("spoilage", "merma")} {pl["spoilage_pct"]} %, {T("make-ready", "arranque")} {pl["setup_sheets"]})'), (T("Board area", "Área de cartón"), f'{pl["board_m2"]} m2')]
        if pl.get("board_cost"):
            rows.append((T("Board cost", "Costo de cartón"), f'{pl["board_cost"]}  ({pl["board_cost_per_1000"]} {T("per 1000", "por millar")})'))
    for k, v in rows:
        txt(10, y, k, 8, False, (0.4, 0.4, 0.4)); txt(80, y, v, 8, True); y -= 5
    txt(10, 14, T("Prepared by: ", "Elaboró: ") + "______________________", 8); txt(110, 14, T("Reviewed by: ", "Revisó: ") + "______________________", 8); txt(205, 14, T("Date: ", "Fecha: ") + "__________", 8)
    c.showPage(); c.save()
    return buf.getvalue()
