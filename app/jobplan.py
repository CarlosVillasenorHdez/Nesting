"""Grouping alternatives for a job with several designs (e.g. lid + base + sleeve of one set).

Every way of splitting the designs into sheets is nested (one die per group) and compared on sheets, dies and overproduction,
so the estimator can see whether printing everything together or in groups is cheaper.
"""
from __future__ import annotations

import dataclasses
import itertools
import math

from .nesting import NestOptions, Part, SheetSpec, nest


def _partitions(items):
    """All set partitions of a list."""
    if not items:
        yield []
        return
    first, rest = items[0], items[1:]
    for p in _partitions(rest):
        yield [[first]] + p
        for i in range(len(p)):
            yield p[:i] + [[first] + p[i]] + p[i + 1:]


def arrangements(parts, names, letters, spec: SheetSpec, opts: NestOptions, qty, spoilage=0.0, setup=0, die_cost=0.0, sheet_price=0.0):
    D = len(parts)
    ux0, uy0, ux1, uy1 = spec.usable()
    usable = (ux1 - ux0) * (uy1 - uy0)
    sheet_area_m2 = spec.width * spec.height / 1e6
    qopts = dataclasses.replace(opts, effort="quick")
    cache = {}

    def group(key):
        if key in cache:
            return cache[key]
        sub = [dataclasses.replace(parts[i], quantity=qty[i], max_up=0) for i in key]
        res = nest(sub, spec, qopts)
        cnt = [0] * len(key)
        for p in res.placements:
            cnt[p.design] += 1
        out = None
        if all(c > 0 for c in cnt):
            sheets = max(math.ceil(qty[i] / c) for i, c in zip(key, cnt))
            area = sum(c * (parts[i].net_area or parts[i].sil.area) for i, c in zip(key, cnt))
            out = {"designs": list(key), "letters": [letters[i] for i in key], "ups": cnt, "sheets": sheets,
                   "overs": [c * sheets - qty[i] for i, c in zip(key, cnt)], "util_pct": round(100 * area / usable, 1) if usable else 0,
                   "to_buy": math.ceil(sheets * (1 + spoilage / 100.0)) + setup, "method": res.method}
        cache[key] = out
        return out

    rows = []
    for part in _partitions(list(range(D))):
        gs = [group(tuple(sorted(g))) for g in part]
        if any(g is None for g in gs):
            continue
        gs.sort(key=lambda g: g["designs"])
        sheets = sum(g["sheets"] for g in gs)
        to_buy = sum(g["to_buy"] for g in gs)
        need_area = sum(qty[i] * (parts[i].net_area or parts[i].sil.area) for i in range(D))
        row = {"label": " | ".join("+".join(g["letters"]) for g in gs), "dies": len(gs), "groups": gs, "sheets": sheets, "to_buy": to_buy,
               "overs_total": sum(sum(g["overs"]) for g in gs), "board_m2": round(to_buy * sheet_area_m2, 2),
               "efficiency_pct": round(100 * need_area / (sheets * spec.width * spec.height), 1) if sheets else 0}
        if sheet_price or die_cost:
            row["cost"] = round(to_buy * sheet_price + len(gs) * die_cost, 2)
        rows.append(row)
    key = (lambda r: (r.get("cost", r["to_buy"]), r["dies"])) if (sheet_price or die_cost) else (lambda r: (r["to_buy"], r["dies"]))
    rows.sort(key=key)
    for i, r in enumerate(rows):
        r["best"] = i == 0
    return rows
