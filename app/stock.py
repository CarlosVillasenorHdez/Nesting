"""Persistent catalogue of boards/planks (JSON file + photos). Single-user, local."""
from __future__ import annotations

import io
import json
import os
import threading
import time
import uuid

from PIL import Image, ImageOps

DATA = os.environ.get("NESTBOX_DATA") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
FILE = os.path.join(DATA, "stock.json")
PHOTOS = os.path.join(DATA, "photos")
_lock = threading.Lock()
FIELDS = ("name", "material", "thickness", "width", "height", "price", "qty", "notes", "blocked", "grain", "origin")


def _load():
    try:
        with open(FILE, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {"planks": []}


def _save(db):
    os.makedirs(DATA, exist_ok=True)
    tmp = FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, indent=1)
    os.replace(tmp, FILE)


def list_planks():
    with _lock:
        return _load()["planks"]


def get(pid):
    with _lock:
        return next((p for p in _load()["planks"] if p["id"] == pid), None)


def _clean(d):
    out = {}
    for k in FIELDS:
        if k in d:
            out[k] = d[k]
    return out


def create(d):
    with _lock:
        db = _load()
        p = {"id": uuid.uuid4().hex[:10], "name": "Plancha", "material": "", "thickness": 0, "width": 1220, "height": 2440, "price": 0,
             "qty": 1, "notes": "", "blocked": [], "grain": "any", "origin": "", "photo": None, "created": time.time()}
        p.update(_clean(d))
        db["planks"].append(p)
        _save(db)
        return p


def update(pid, d):
    with _lock:
        db = _load()
        for p in db["planks"]:
            if p["id"] == pid:
                p.update(_clean(d))
                _save(db)
                return p
    return None


def delete(pid):
    with _lock:
        db = _load()
        keep = [p for p in db["planks"] if p["id"] != pid]
        if len(keep) == len(db["planks"]):
            return False
        for p in db["planks"]:
            if p["id"] == pid and p.get("photo"):
                try:
                    os.remove(os.path.join(PHOTOS, p["photo"]))
                except OSError:
                    pass
        db["planks"] = keep
        _save(db)
        return True


def set_photo(pid, data):
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    if max(im.size) > 1800:
        k = 1800 / max(im.size)
        im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    os.makedirs(PHOTOS, exist_ok=True)
    name = f"{pid}.jpg"
    im.save(os.path.join(PHOTOS, name), "JPEG", quality=88)
    with _lock:
        db = _load()
        for p in db["planks"]:
            if p["id"] == pid:
                p["photo"] = name
                _save(db)
                return p
    return None


def photo_path(pid):
    p = get(pid)
    if p and p.get("photo"):
        f = os.path.join(PHOTOS, p["photo"])
        return f if os.path.exists(f) else None
    return None
